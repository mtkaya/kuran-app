import Capacitor
import UIKit
import WearEngineSDK
import HuaweiPrayerCore

private struct HuaweiConfiguration {
    let clientID: String, clientSecret: String, schemeSecret: String, watchFingerprint: String
    static func load() -> HuaweiConfiguration? {
        // Native-only, locally supplied mobile SDK configuration. Never exposed to JS/logs.
        guard Bundle.main.bundleIdentifier == HuaweiPeer.phoneBundle,
              let url = Bundle.main.url(forResource: "HuaweiWearEngine.local", withExtension: "plist", subdirectory: "HuaweiResources"),
              let data = try? Data(contentsOf: url),
              let values = try? PropertyListSerialization.propertyList(from: data, format: nil) as? [String: String],
              Set(values.keys) == Set(["clientID", "clientSecret", "schemeSecret", "watchFingerprint"]),
              let id = values["clientID"], id.range(of: "^[0-9]{5,32}$", options: .regularExpression) != nil,
              let secret = values["clientSecret"], !secret.isEmpty, secret.count <= 1024,
              let scheme = values["schemeSecret"], !scheme.isEmpty, scheme.count <= 1024,
              let fingerprint = values["watchFingerprint"], fingerprint.count <= 127,
              fingerprint.hasPrefix(HuaweiPeer.watchBundle + "_"),
              let key = Data(base64Encoded: String(fingerprint.dropFirst(HuaweiPeer.watchBundle.count + 1))),
              key.count == 65, key.first == 4 else { return nil }
        return HuaweiConfiguration(clientID: id, clientSecret: secret, schemeSecret: scheme, watchFingerprint: fingerprint)
    }
}

@objc(HuaweiPrayerPlugin)
public final class HuaweiPrayerPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "HuaweiPrayerPlugin"
    public let jsName = "HuaweiPrayer"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "availability", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "devices", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sync", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancelSync", returnType: CAPPluginReturnPromise)
    ]
    private static weak var current: HuaweiPrayerPlugin?
    private var paired: [String: WESDevice] = [:]
    private var discovery: CAPPluginCall?
    private var discoveryToken = UUID()
    private var discoveryTimeout: DispatchWorkItem?
    private var transfer: PrayerTransfer?
    private var transferCall: CAPPluginCall?
    private var transferTimeout: DispatchWorkItem?
    private let receiverGate = PrayerReceiverGate()
    private var receiverDevice: WESDevice?
    private var receiverSource: WESIdentityInfo?
    private var receiverDestination: WESIdentityInfo?
    private var receiverToken: UUID?
    private var observer: NSObjectProtocol?

    override public func load() {
        Self.current = self
        observer = NotificationCenter.default.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in
            self?.finish(error: "background")
        }
    }
    deinit { if let observer { NotificationCenter.default.removeObserver(observer) } }

    // Auth callbacks never enter JS (including expired/cold-start callbacks).
    // Huawei validates an outstanding auth result; unrelated links still reach Capacitor.
    static func handleAuthURL(_ url: URL) -> Bool {
        guard HuaweiPeer.isAuthCallback(url) else { return false }
        if let plugin = current, plugin.discovery != nil { HiWear.getAuthClient().processAuthResult(with: url) }
        return true
    }
    @objc func availability(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["available": HuaweiConfiguration.load() != nil, "reason": "configuration-required"])
        }
    }
    @objc func devices(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [self] in
            guard let config = HuaweiConfiguration.load() else { call.reject("configuration-required"); return }
            guard discovery == nil, transfer == nil, receiverGate.canBegin else { call.reject("busy"); return }
            guard UIApplication.shared.applicationState == .active else { call.reject("background"); return }
            paired.removeAll(); discovery = call; discoveryToken = UUID()
            let token = discoveryToken
            let timeout = DispatchWorkItem { [weak self] in self?.finishDiscovery(token, error: "authorization-timeout") }
            discoveryTimeout = timeout; DispatchQueue.main.asyncAfter(deadline: .now() + 90, execute: timeout)
            HiWear.getAuthClient().auth(withClientId: config.clientID, scheme: HuaweiPeer.callback,
                schemeSecret: config.schemeSecret, clientSecret: config.clientSecret,
                srcPkgName: HuaweiPeer.phoneBundle, destPkgName: HuaweiPeer.watchBundle) { [weak self] success, _ in
                DispatchQueue.main.async {
                    guard let self, self.discovery != nil, self.discoveryToken == token else { return }
                    guard success else { self.finishDiscovery(token, error: "authorization-denied"); return }
                    HiWear.getDeviceClient().getCommonDevices { [weak self] status, devices in
                        DispatchQueue.main.async {
                            guard let self, self.discovery != nil, self.discoveryToken == token else { return }
                            guard status == .WESErrorCodeSuccess else { self.finishDiscovery(token, error: "device-query-failed"); return }
                            // Only SDK-supported devices. Opaque session IDs, not hardware UUIDs, enter JS.
                            var result: [[String: String]] = []
                            for device in devices ?? [] {
                                guard let uuid = device.uuid, !uuid.isEmpty else { continue }
                                let id = UUID().uuidString; self.paired[id] = device
                                result.append(["id": id, "name": String((device.deviceName ?? "Huawei watch").prefix(80))])
                            }
                            self.discoveryTimeout?.cancel(); self.discoveryTimeout = nil
                            let call = self.discovery; self.discovery = nil
                            call?.resolve(["devices": result])
                        }
                    }
                }
            }
        }
    }
    private func finishDiscovery(_ token: UUID, error: String) {
        guard token == discoveryToken, let call = discovery else { return }
        discovery = nil; discoveryTimeout?.cancel(); discoveryTimeout = nil; call.reject(error)
    }
    @objc func sync(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [self] in
            guard let config = HuaweiConfiguration.load() else { call.reject("configuration-required"); return }
            guard transfer == nil, discovery == nil, receiverGate.canBegin else { call.reject("busy"); return }
            guard UIApplication.shared.applicationState == .active else { call.reject("background"); return }
            guard let id = call.getString("deviceId"), let device = paired[id],
                  let payload = call.getString("payload"), let packet = PrayerPacket(payload: payload) else { call.reject("invalid-packet-or-device"); return }
            let attempt = PrayerTransfer(packet: packet); transfer = attempt; transferCall = call
            let timeout = DispatchWorkItem { [weak self] in
                guard self?.transfer?.token == attempt.token else { return }; self?.finish(error: "ack-timeout")
            }
            transferTimeout = timeout; DispatchQueue.main.asyncAfter(deadline: .now() + 25, execute: timeout)
            HiWear.getDeviceClient().connect(device) { [weak self] status, state in
                DispatchQueue.main.async {
                    guard let self, self.isActive(attempt) else { return }
                    guard status == .WESErrorCodeSuccess, state == .stateConnected,
                          let current = HiWear.getDeviceClient().getCurrentDevices(),
                          current.uuid == device.uuid, current.connectState == .stateConnected else { self.finish(error: "device-disconnected"); return }
                    // ping returns an explicit not-installed/not-running failure, not a fake success.
                    HiWear.getP2PClient().ping(current, srcPkgName: HuaweiPeer.phoneBundle, destPkgName: HuaweiPeer.watchBundle) { [weak self] status in
                        DispatchQueue.main.async {
                            guard let self, self.isActive(attempt) else { return }
                            guard status == .WESErrorCodeP2PWatchAPPRunning else { self.finish(error: "watch-app-unavailable"); return }
                            self.listenAndSend(attempt, device: current, config: config)
                        }
                    }
                }
            }
        }
    }
    private func isActive(_ attempt: PrayerTransfer) -> Bool {
        transfer?.token == attempt.token && attempt.pending && UIApplication.shared.applicationState == .active
    }
    private func identity(_ bundle: String, _ fingerprint: String) -> WESIdentityInfo {
        let info = WESIdentityInfo(); info.mPackageName = bundle; info.mFingerPrint = fingerprint; return info
    }
    private func listenAndSend(_ attempt: PrayerTransfer, device: WESDevice, config: HuaweiConfiguration) {
        guard receiverGate.begin() else { finish(error: "busy"); return }
        let phone = identity(HuaweiPeer.phoneBundle, HuaweiPeer.phoneIdentity)
        let watch = identity(HuaweiPeer.watchBundle, config.watchFingerprint)
        receiverDevice = device; receiverSource = watch; receiverDestination = phone
        receiverToken = attempt.token
        var sent = false
        HiWear.getP2PClient().registerReceiver(device, srcInfo: watch, destInfo: phone) { [weak self] status, message in
            DispatchQueue.main.async {
                guard let self, self.receiverToken == attempt.token else { return }
                self.receiverGate.registrationFinished()
                guard self.isActive(attempt) else {
                    // Registration can finish after cancellation. Keep the gate closed until
                    // unregister completes; a late cleanup must never remove a newer receiver.
                    if self.transfer == nil { self.removeReceiver() }
                    return
                }
                guard status == .WESErrorCodeSuccess else { self.finish(error: "receive-failed"); return }
                if let message {
                    guard message.type == .data, let data = message.data,
                          let ack = attempt.receive(data) else { return }
                    self.finish(ack: ack)
                } else if !sent {
                    sent = true
                    guard attempt.packet.isCurrent() else { self.finish(error: "stale"); return }
                    let data = WESP2PData(); data.isTLVFormat = false; data.payloadData = Data(attempt.packet.payload.utf8)
                    let message = WESP2PMessage(); message.type = .data; message.p2pData = data
                    HiWear.getP2PClient().send(device, message: message, srcInfo: phone, destInfo: watch) { [weak self] status, _ in
                        DispatchQueue.main.async {
                            guard let self, self.isActive(attempt) else { return }
                            // Both SDK progress/sent statuses still require a stored ACK.
                            if status != .WESErrorCodeCommSuccess && status != .WESErrorCodeSuccess { self.finish(error: "send-failed") }
                        }
                    }
                }
            }
        }
    }
    private func finish(ack: [String: Any]? = nil, error: String = "cancelled") {
        guard let call = transferCall else { return }
        transfer?.cancel(); transfer = nil; transferCall = nil
        transferTimeout?.cancel(); transferTimeout = nil
        removeReceiver()
        if let ack { call.resolve(["ack": ack]) } else { call.reject(error) }
    }
    private func removeReceiver() {
        guard let device = receiverDevice, let source = receiverSource, let destination = receiverDestination,
              let token = receiverToken, receiverGate.requestRemoval() else { return }
        // Intentionally no optimistic timeout unlock: uncertain cleanup cannot start another
        // receiver on the same SDK singleton. App restart is safer than reporting false success.
        HiWear.getP2PClient().unRegisterReceiver(device, srcInfo: source, destInfo: destination) { [weak self] status, _ in
            DispatchQueue.main.async {
                guard let self, self.receiverToken == token else { return }
                self.receiverGate.removalFinished(success: status == .WESErrorCodeSuccess)
                guard status == .WESErrorCodeSuccess else { return }
                self.receiverDevice = nil; self.receiverSource = nil; self.receiverDestination = nil
                self.receiverToken = nil
            }
        }
    }
    @objc func cancelSync(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [self] in finish(error: "cancelled"); call.resolve() }
    }
}
