// Wear Engine is a singleton. Never start a newer receiver while an older SDK
// registration/unregistration is uncertain. A timed-out registration may return late.
public final class PrayerReceiverGate {
    private enum State { case idle, registering, registered, waitingToRemove, removing, blocked }
    private var state: State = .idle
    public var canBegin: Bool { state == .idle }
    public init() {}
    @discardableResult public func begin() -> Bool {
        guard canBegin else { return false }
        state = .registering; return true
    }
    public func registrationFinished() {
        if state == .registering || state == .waitingToRemove { state = .registered }
    }
    public func requestRemoval() -> Bool {
        if state == .registering { state = .waitingToRemove; return false }
        guard state == .registered else { return false }
        state = .removing; return true
    }
    public func removalFinished(success: Bool) {
        guard state == .removing else { return }
        state = success ? .idle : .blocked
    }
}
