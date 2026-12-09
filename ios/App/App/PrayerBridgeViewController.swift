import Capacitor

final class PrayerBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(HuaweiPrayerPlugin())
    }
}
