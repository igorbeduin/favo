import Foundation

/// Modelos Swift completos da v0 espelhando `contracts/openapi.yaml` (ADR 001).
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

public enum GroupStatus: String, Codable, Sendable {
    case active
    case archivedReadonly = "archived_readonly"
}

public enum PlacePrivacy: String, Codable, Sendable {
    case `public`
    case `private`
}

public enum RsvpStatus: String, Codable, Sendable {
    case going
    case maybe
    case notGoing = "not_going"
}

public enum NoteVisibility: String, Codable, Sendable {
    case group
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

public struct AuthResponse: Codable, Equatable, Sendable {
    public let token: String
    public let user: UserProfile
}

public struct FriendEntry: Codable, Equatable, Sendable, Identifiable {
    public let friendshipId: UUID
    public let userId: UUID
    public let handle: String
    public let displayName: String
    public let avatarUrl: String?
    public let updatedAt: String

    public var id: UUID { friendshipId }
}

public struct FriendListResponse: Codable, Equatable, Sendable {
    public let accepted: [FriendEntry]
    public let incomingPending: [FriendEntry]
    public let outgoingPending: [FriendEntry]
}

public struct GroupSummary: Codable, Equatable, Sendable, Identifiable {
    public let id: UUID
    public let slug: String
    public let name: String
    public let description: String
    public let visibility: GroupVisibility
    public let isPublicListing: Bool
    public let status: GroupStatus
    public let coverUrl: String?
    public let preset: String
    public let enabledModules: [String]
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

public struct RsvpCounts: Codable, Equatable, Sendable {
    public let going: Int
    public let maybe: Int
    public let notGoing: Int
}

public struct MeetupItem: Codable, Equatable, Sendable, Identifiable {
    public let id: UUID
    public let groupId: UUID
    public let title: String
    public let description: String
    public let startsAt: String
    public let endsAt: String?
    public let status: String
    public let rsvpCounts: RsvpCounts
    public let myRsvp: RsvpStatus?
    public let place: PlaceView?
}

public struct ProposalItem: Codable, Equatable, Sendable, Identifiable {
    public let id: UUID
    public let note: String
    public let votes: Int
    public let votedByMe: Bool
    public let place: PlaceView
}

public struct VotingSummary: Codable, Equatable, Sendable {
    public let leaderIds: [UUID]
    public let isTie: Bool
    public let winnerProposalId: UUID?
}

public struct ProposalsResponse: Codable, Equatable, Sendable {
    public let proposals: [ProposalItem]
    public let summary: VotingSummary
}

public struct FrequentPlaceItem: Codable, Equatable, Sendable {
    public let visitCount: Int
    public let lastVisitedAt: String
    public let place: PlaceView
}

public struct SessionMinutes: Codable, Equatable, Sendable {
    public let bodyMarkdown: String
    public let updatedAt: String
}

public struct GroupSessionHistoryItem: Codable, Equatable, Sendable {
    public let meetupId: UUID
    public let originGroupId: UUID?
    public let originGroupName: String?
    public let title: String
    public let startsAt: String
    public let status: String
    public let placeName: String?
    public let minutesMarkdown: String?
    public let groupNotesCount: Int
    public let hasMyPrivateNote: Bool
}

public struct ModuleCatalogItem: Codable, Equatable, Sendable {
    public let key: String
    public let category: String
    public let namePtBr: String
    public let nameEn: String
    public let descriptionPtBr: String
    public let supportsEntries: Bool
    public let externalCatalog: String?
}

public struct CatalogSearchItem: Codable, Equatable, Sendable {
    public let source: String
    public let externalId: String
    public let title: String
    public let subtitle: String?
    public let year: Int?
}

public struct CatalogSearchResponse: Codable, Equatable, Sendable {
    public let source: String
    public let query: String
    public let mode: String
    public let items: [CatalogSearchItem]
}

public struct WinnerStanding: Codable, Equatable, Sendable {
    public let name: String
    public let wins: Int
    public let sources: [String]
}

public struct ConsolidatedStatsSummary: Codable, Equatable, Sendable {
    public let totalSessions: Int
    public let totalEntries: Int
    public let entriesByModule: [String: Int]
    public let winnersBoard: [WinnerStanding]
}

public struct GroupRef: Codable, Equatable, Sendable {
    public let id: UUID
    public let slug: String
    public let name: String
}

public struct GroupMergeSourceInfo: Codable, Equatable, Sendable {
    public let mergeId: UUID
    public let mergedAt: String
    public let sourceGroupA: GroupRef
    public let sourceGroupB: GroupRef
    public let approvedByAName: String
    public let approvedByBName: String
}

public struct GroupLineageResponse: Codable, Equatable, Sendable {
    public let groupId: UUID
    public let ancestorGroupIds: [UUID]
    public let mergedFrom: GroupMergeSourceInfo?
    public let mergedInto: GroupRef?
}

public struct MergeProposalItem: Codable, Equatable, Sendable, Identifiable {
    public let id: UUID
    public let sourceGroupAId: UUID
    public let sourceGroupAName: String
    public let sourceGroupBId: UUID
    public let sourceGroupBName: String
    public let newName: String
    public let status: String
    public let resultingGroupId: UUID?
    public let canApprove: Bool
}
