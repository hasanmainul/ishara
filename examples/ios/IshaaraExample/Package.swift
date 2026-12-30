// swift-tools-version:6.0
import PackageDescription

let package = Package(
    name: "IshaaraExample",
    platforms: [
        .iOS(.v15),
        .macOS(.v13),
    ],
    dependencies: [
        .package(path: "../IshaaraAPI"),
    ],
    targets: [
        .executableTarget(
            name: "IshaaraExample",
            dependencies: [
                .product(name: "IshaaraAPI", package: "IshaaraAPI"),
            ]
        ),
    ],
    swiftLanguageModes: [.v6]
)
