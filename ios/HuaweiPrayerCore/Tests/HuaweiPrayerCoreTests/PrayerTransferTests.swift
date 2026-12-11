import XCTest
@testable import HuaweiPrayerCore

final class PrayerTransferTests: XCTestCase {
    let now = Date(timeIntervalSince1970: 1785574800) // synthetic fixture, not prayer-time verification
    func object() -> [String: Any] {
        ["v": 1, "kind": "schedule", "id": "synthetic-test-packet", "rev": 1785574800000,
         "source": "diyanet", "zone": "Europe/Istanbul", "city": ["id": 1, "name": "Test"],
         "days": [["date": "2026-08-01", "offset": 180, "times": [1785553200,1785556800,1785571200,1785582000,1785592800,1785600000]]]]
    }
    func json(_ object: [String: Any]) -> String { String(data: try! JSONSerialization.data(withJSONObject: object, options: [.sortedKeys]), encoding: .utf8)! }
    func packet() -> PrayerPacket { PrayerPacket(payload: json(object()), now: now)! }
    func ack() -> [String: Any] { ["v": 1, "kind": "ack", "id": "synthetic-test-packet", "rev": 1785574800000, "status": "stored"] }
    func testOnlyExactDurableAckCompletesOnce() {
        let transfer = PrayerTransfer(packet: packet())
        XCTAssertTrue(transfer.pending) // send success alone has no completion API
        for status in ["sent", "storage-error", "busy"] {
            var value = ack(); value["status"] = status
            XCTAssertNil(transfer.receive(Data(json(value).utf8), now: now))
            XCTAssertTrue(transfer.pending)
        }
        XCTAssertNotNil(transfer.receive(Data(json(ack()).utf8), now: now))
        XCTAssertFalse(transfer.pending)
        XCTAssertNil(transfer.receive(Data(json(ack()).utf8), now: now))
    }
    func testWrongIdentityRevisionExtraFieldsAndBooleansAreNotAck() {
        for (key, value) in [("id", "another-packet" as Any), ("rev", 1785574800001), ("notes", "private"), ("v", true)] {
            var a = ack(); a[key] = value
            XCTAssertNil(packet().storedAck(Data(json(a).utf8), now: now))
        }
    }
    func testCancellationTimeoutAndLateAckCannotSucceed() {
        let old = PrayerTransfer(packet: packet()); old.cancel()
        let newer = PrayerTransfer(packet: packet())
        XCTAssertNil(old.receive(Data(json(ack()).utf8), now: now))
        XCTAssertTrue(newer.pending)
        XCTAssertNil(newer.receive(Data(json(ack()).utf8), now: now.addingTimeInterval(86400)))
        newer.cancel(); XCTAssertFalse(newer.pending)
    }
    func testNativeBoundaryRejectsPrivateFieldsMalformedStaleAndOversizePackets() {
        var extra = object(); extra["notes"] = "never sent"
        XCTAssertNil(PrayerPacket(payload: json(extra), now: now))
        XCTAssertNil(PrayerPacket(payload: "broken", now: now))
        XCTAssertNil(PrayerPacket(payload: json(object()), now: now.addingTimeInterval(86400)))
        XCTAssertNil(PrayerPacket(payload: json(object()) + String(repeating: " ", count: 1024), now: now))
        var boolean = object(); boolean["v"] = true
        XCTAssertNil(PrayerPacket(payload: json(boolean), now: now))
    }
    func testRejectsNonConsecutiveDaysInvalidOffsetAndDuplicateTimes() {
        for day: [String: Any] in [
            ["date": "2026-08-01", "offset": 60, "times": [1785553200,1785556800,1785571200,1785582000,1785592800,1785600000]],
            ["date": "2026-08-01", "offset": 180, "times": [1785553200,1785553200,1785571200,1785582000,1785592800,1785600000]],
            ["date": "2026-02-30", "offset": 180, "times": []]
        ] {
            var value = object(); value["days"] = [day]
            XCTAssertNil(PrayerPacket(payload: json(value), now: now))
        }
        var value = object(); let days = value["days"] as! [[String: Any]]; value["days"] = days + days
        XCTAssertNil(PrayerPacket(payload: json(value), now: now))
    }
    func testCallbackIsExactAndPreservesUnrelatedDeepLinks() {
        XCTAssertTrue(HuaweiPeer.isAuthCallback(URL(string: HuaweiPeer.callback + "?code=synthetic")!))
        for url in ["evil://healthkit/comeback", "quranwearengine://evil/comeback", "quranwearengine://healthkit/comeback/extra", "https://example.com/?next=quranwearengine://healthkit/comeback", "quranwearengine://healthkit:12/comeback", "quranwearengine://user@healthkit/comeback"] {
            XCTAssertFalse(HuaweiPeer.isAuthCallback(URL(string: url)!))
        }
    }
    func testOnlyReencodedValidatedJsonIsForwarded() {
        let duplicate = "{\"v\":\"hidden-private-value\"," + json(object()).dropFirst()
        let parsed = PrayerPacket(payload: duplicate, now: now)
        // A parser may reject duplicate keys; if it accepts them, never forward raw input.
        if let parsed {
            XCTAssertFalse(parsed.payload.contains("hidden-private-value"))
            XCTAssertNotNil(PrayerPacket(payload: parsed.payload, now: now))
        }
    }
}
