// swift-tools-version: 5.9
import PackageDescription

let package = Package(name: "HuaweiPrayerCore", platforms: [.iOS(.v15), .macOS(.v12)],
    products: [.library(name: "HuaweiPrayerCore", targets: ["HuaweiPrayerCore"])],
    targets: [.target(name: "HuaweiPrayerCore"), .testTarget(name: "HuaweiPrayerCoreTests", dependencies: ["HuaweiPrayerCore"])])
