import XCTest
@testable import FavoKit

final class FavoKitTests: XCTestCase {
    func testBuildsAppleGoogleAndWazeDeepLinks() {
        let links = FavoMapNavigation.buildLinks(latitude: -15.793889, longitude: -47.882778, label: "Bar Central")
        XCTAssertNotNil(links)
        XCTAssertTrue(links?.appleMaps.absoluteString.contains("ll=-15.793889,-47.882778") == true)
        XCTAssertTrue(links?.googleMaps.absoluteString.contains("-15.793889,-47.882778") == true)
        XCTAssertEqual(links?.waze.absoluteString, "https://waze.com/ul?ll=-15.793889,-47.882778&navigate=yes")
    }
}
