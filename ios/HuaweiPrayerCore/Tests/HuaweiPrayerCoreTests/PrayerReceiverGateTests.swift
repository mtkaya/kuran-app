import XCTest
@testable import HuaweiPrayerCore

final class PrayerReceiverGateTests: XCTestCase {
    func testCancellationDuringRegistrationWaitsForLateCompletion() {
        let gate = PrayerReceiverGate()
        XCTAssertTrue(gate.begin()); XCTAssertFalse(gate.requestRemoval())
        XCTAssertFalse(gate.canBegin); XCTAssertFalse(gate.begin())
        gate.registrationFinished()
        XCTAssertTrue(gate.requestRemoval()); XCTAssertFalse(gate.canBegin)
        gate.removalFinished(success: true); XCTAssertTrue(gate.canBegin)
    }
    func testMissingOrFailedCleanupCannotUnlockNewReceiver() {
        let gate = PrayerReceiverGate(); gate.begin(); gate.registrationFinished()
        XCTAssertTrue(gate.requestRemoval()); XCTAssertFalse(gate.requestRemoval())
        XCTAssertFalse(gate.canBegin)
        gate.removalFinished(success: false); XCTAssertFalse(gate.begin())
        gate.removalFinished(success: true); XCTAssertFalse(gate.canBegin)
    }
    func testDuplicateOldRegistrationCallbackCannotReopenGate() {
        let gate = PrayerReceiverGate(); gate.begin(); gate.registrationFinished()
        XCTAssertTrue(gate.requestRemoval()); gate.registrationFinished()
        XCTAssertFalse(gate.canBegin); XCTAssertFalse(gate.requestRemoval())
        gate.removalFinished(success: true); gate.registrationFinished()
        XCTAssertTrue(gate.canBegin)
    }
}
