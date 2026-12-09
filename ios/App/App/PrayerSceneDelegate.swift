import UIKit

// One scene, the existing Main storyboard and Capacitor bridge are retained.
// iOS 27 requires scene lifecycle when built with the iOS 27 SDK.
final class PrayerSceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard scene is UIWindowScene else { return }
        // Existing Capacitor plugins may still consult the application delegate's window.
        (UIApplication.shared.delegate as? AppDelegate)?.window = window
        window?.rootViewController?.loadViewIfNeeded()
        window?.makeKeyAndVisible()
        for context in connectionOptions.urlContexts { forward(context) }
        for activity in connectionOptions.userActivities { forward(activity) }
    }
    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        for context in URLContexts { forward(context) }
    }
    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) { forward(userActivity) }

    private func forward(_ context: UIOpenURLContext) {
        guard let delegate = UIApplication.shared.delegate as? AppDelegate else { return }
        var options: [UIApplication.OpenURLOptionsKey: Any] = [.openInPlace: context.options.openInPlace]
        if let source = context.options.sourceApplication { options[.sourceApplication] = source }
        if let annotation = context.options.annotation { options[.annotation] = annotation }
        _ = delegate.application(UIApplication.shared, open: context.url, options: options)
    }
    private func forward(_ activity: NSUserActivity) {
        guard let delegate = UIApplication.shared.delegate as? AppDelegate else { return }
        _ = delegate.application(UIApplication.shared, continue: activity, restorationHandler: { _ in })
    }
}
