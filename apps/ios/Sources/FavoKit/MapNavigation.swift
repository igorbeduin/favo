import Foundation

/// Construtor nativo iOS de deep links de mapas (ADR 002): MapKit / Apple Maps, Google Maps e Waze.
public enum FavoMapNavigation {
    public static func buildLinks(latitude: Double, longitude: Double, label: String? = nil) -> NavigationLinks? {
        let lat = String(format: "%.6f", latitude)
        let lng = String(format: "%.6f", longitude)

        var appleComponents = URLComponents(string: "https://maps.apple.com/")
        var appleItems = [URLQueryItem(name: "ll", value: "\(lat),\(lng)")]
        if let label, !label.isEmpty {
            appleItems.append(URLQueryItem(name: "q", value: label))
        }
        appleComponents?.queryItems = appleItems

        guard
            let googleMaps = URL(string: "https://www.google.com/maps/search/?api=1&query=\(lat),\(lng)"),
            let appleMaps = appleComponents?.url,
            let waze = URL(string: "https://waze.com/ul?ll=\(lat),\(lng)&navigate=yes")
        else {
            return nil
        }

        return NavigationLinks(googleMaps: googleMaps, appleMaps: appleMaps, waze: waze)
    }
}
