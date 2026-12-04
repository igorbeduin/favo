// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "FavoKit",
    platforms: [
        .iOS(.v17),
        .macOS(.v14)
    ],
    products: [
        .library(
            name: "FavoKit",
            targets: ["FavoKit"]
        )
    ],
    targets: [
        .target(
            name: "FavoKit",
            path: "Sources/FavoKit"
        ),
        .testTarget(
            name: "FavoKitTests",
            dependencies: ["FavoKit"],
            path: "Tests/FavoKitTests"
        )
    ]
)
