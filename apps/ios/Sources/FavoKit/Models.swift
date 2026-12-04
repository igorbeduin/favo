import Foundation

/// Modelos Swift espelhando `contracts/openapi.yaml` (ADR 001).
public enum FavoLocale: String, Codable, Sendable {
    case ptBR = "pt-BR"
    case en = "en"
}

public enum FavoThemePreference: String, Codable, Sendable {
    case system
    case light
    case dark
}

public enum GroupVisibility: String, Codable, Sendable {
    case closed
    case open
}

public enum PlacePrivacy: String, Codable, Sendable {
    case `public`
    case `private`
}

public struct UserProfile: Codable, Equatable, Sendable, Identifiable {
    public let id: UUID
    public let email: String
    public let handle: String
    public let displayName: String
    public let avatarUrl: String?
    public let locale: FavoLocale
    public let themePreference: FavoThemePreference
}

public struct NavigationLinks: Codable, Equatable, Sendable {
    public let googleMaps: URL
    public let appleMaps: URL
    public let waze: URL
}

public struct PlaceView: Codable, Equatable, Sendable, Identifiable {
    public let id: UUID
    public let name: String
    public let privacy: PlacePrivacy
    public let addressHidden: Bool
    public let formattedAddress: String?
    public let latitude: Double?
    public let longitude: Double?
    public let category: String
    public let navigation: NavigationLinks?
}
