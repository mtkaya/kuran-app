import Foundation
import CoreFoundation

// Native boundary validation mirrors the shared phone/watch protocol. No religious text.
public struct PrayerPacket {
    public let payload: String
    public let id: String
    public let revision: Int64
    private let dates: [String]

    private static func keys(_ value: [String: Any], _ expected: [String]) -> Bool {
        Set(value.keys) == Set(expected)
    }
    private static func integer(_ value: Any?) -> Int64? {
        guard let n = value as? NSNumber, CFGetTypeID(n) != CFBooleanGetTypeID(),
              n.doubleValue.isFinite, n.doubleValue.rounded() == n.doubleValue,
              abs(n.doubleValue) <= 9_007_199_254_740_991 else { return nil }
        return n.int64Value
    }
    private static func dateString(_ date: Date) -> String {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.timeZone = TimeZone(secondsFromGMT: 0)
        formatter.dateFormat = "yyyy-MM-dd"
        return formatter.string(from: date)
    }
    public init?(payload: String, now: Date = Date()) {
        guard let data = payload.data(using: .utf8), data.count <= 1024,
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              Self.keys(obj, ["v", "kind", "id", "rev", "source", "zone", "city", "days"]),
              Self.integer(obj["v"]) == 1, obj["kind"] as? String == "schedule",
              obj["source"] as? String == "diyanet", obj["zone"] as? String == "Europe/Istanbul",
              let id = obj["id"] as? String, id.range(of: "^[a-zA-Z0-9-]{16,64}$", options: .regularExpression) != nil,
              let rev = Self.integer(obj["rev"]), (946684800000...4102444800000).contains(rev),
              let city = obj["city"] as? [String: Any], Self.keys(city, ["id", "name"]),
              let cityID = Self.integer(city["id"]), (1...2147483647).contains(cityID),
              let name = city["name"] as? String, !name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              name.utf8.count <= 160, name.rangeOfCharacter(from: .controlCharacters) == nil,
              let days = obj["days"] as? [[String: Any]], (1...7).contains(days.count) else { return nil }
        var dates: [String] = []
        var previousDate: Date?
        let formatter = ISO8601DateFormatter()
        for day in days {
            guard Self.keys(day, ["date", "offset", "times"]), Self.integer(day["offset"]) == 180,
                  let date = day["date"] as? String,
                  date.range(of: "^20[0-9]{2}-[0-9]{2}-[0-9]{2}$", options: .regularExpression) != nil,
                  let midnight = formatter.date(from: date + "T00:00:00Z"), Self.dateString(midnight) == date,
                  let times = day["times"] as? [Any], times.count == 6 else { return nil }
            if let previous = previousDate, midnight.timeIntervalSince(previous) != 86400 { return nil }
            var previous: Int64 = 0
            for value in times {
                guard let time = Self.integer(value), (946684800...4102444800).contains(time), time > previous,
                      Self.dateString(Date(timeIntervalSince1970: Double(time + 10800))) == date else { return nil }
                previous = time
            }
            previousDate = midnight
            dates.append(date)
        }
        // Re-encode the validated object: duplicate JSON keys/whitespace cannot hide
        // extra raw bytes in a native bridge request that is forwarded to the watch.
        guard let canonical = try? JSONSerialization.data(withJSONObject: obj, options: [.sortedKeys]),
              canonical.count <= 1024, let text = String(data: canonical, encoding: .utf8) else { return nil }
        self.payload = text; self.id = id; self.revision = rev; self.dates = dates
        guard isCurrent(now: now) else { return nil }
    }
    public func isCurrent(now: Date = Date()) -> Bool {
        dates.contains(Self.dateString(now.addingTimeInterval(10800)))
    }
    public func storedAck(_ data: Data, now: Date = Date()) -> [String: Any]? {
        guard data.count <= 1024, isCurrent(now: now),
              let ack = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              Self.keys(ack, ["v", "kind", "id", "rev", "status"]),
              Self.integer(ack["v"]) == 1, ack["kind"] as? String == "ack",
              ack["id"] as? String == id, Self.integer(ack["rev"]) == revision,
              ack["status"] as? String == "stored" else { return nil }
        return ack
    }
}

// Main-queue confined by the Capacitor bridge. SDK send progress never completes it.
public final class PrayerTransfer {
    public let token = UUID()
    public let packet: PrayerPacket
    public private(set) var pending = true
    public init(packet: PrayerPacket) { self.packet = packet }
    public func cancel() { pending = false }
    public func receive(_ data: Data, now: Date = Date()) -> [String: Any]? {
        guard pending, let ack = packet.storedAck(data, now: now) else { return nil }
        pending = false
        return ack
    }
}

public enum HuaweiPeer {
    public static let phoneBundle = "com.arfhause.kuran.multilang"
    public static let watchBundle = "com.arfhause.quran.prayerwatch"
    public static let phoneIdentity = "quran-ios-prayer-v1" // public, not an Apple fingerprint
    public static let callback = "quranwearengine://healthkit/comeback"
    public static func isAuthCallback(_ url: URL) -> Bool {
        guard let parts = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return false }
        return parts.scheme == "quranwearengine" && parts.host == "healthkit" && parts.path == "/comeback"
            && parts.user == nil && parts.password == nil && parts.port == nil && parts.fragment == nil
    }
}
