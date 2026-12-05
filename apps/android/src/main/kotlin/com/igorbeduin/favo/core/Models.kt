package com.igorbeduin.favo.core

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Modelos Kotlin completos da v0 espelhando `contracts/openapi.yaml` (ADR 001).
 */
@Serializable
enum class FavoLocale {
    @SerialName("pt-BR") PT_BR,
    @SerialName("en") EN,
}

@Serializable
enum class FavoThemePreference {
    @SerialName("system") SYSTEM,
    @SerialName("light") LIGHT,
    @SerialName("dark") DARK,
}

@Serializable
enum class GroupVisibility {
    @SerialName("closed") CLOSED,
    @SerialName("open") OPEN,
}

@Serializable
enum class GroupStatus {
    @SerialName("active") ACTIVE,
    @SerialName("archived_readonly") ARCHIVED_READONLY,
}

@Serializable
enum class PlacePrivacy {
    @SerialName("public") PUBLIC,
    @SerialName("private") PRIVATE,
}

@Serializable
enum class RsvpStatus {
    @SerialName("going") GOING,
    @SerialName("maybe") MAYBE,
    @SerialName("not_going") NOT_GOING,
}

@Serializable
data class UserProfile(
    val id: String,
    val email: String,
    val handle: String,
    val displayName: String,
    val avatarUrl: String? = null,
    val locale: FavoLocale = FavoLocale.PT_BR,
    val themePreference: FavoThemePreference = FavoThemePreference.SYSTEM,
)

@Serializable
data class AuthResponse(
    val token: String,
    val user: UserProfile,
)

@Serializable
data class FriendEntry(
    val friendshipId: String,
    val userId: String,
    val handle: String,
    val displayName: String,
    val avatarUrl: String? = null,
    val updatedAt: String,
)

@Serializable
data class FriendListResponse(
    val accepted: List<FriendEntry>,
    val incomingPending: List<FriendEntry>,
    val outgoingPending: List<FriendEntry>,
)

@Serializable
data class GroupSummary(
    val id: String,
    val slug: String,
    val name: String,
    val description: String = "",
    val visibility: GroupVisibility,
    val isPublicListing: Boolean = false,
    val status: GroupStatus = GroupStatus.ACTIVE,
    val coverUrl: String? = null,
    val preset: String = "custom",
    val enabledModules: List<String> = emptyList(),
)

@Serializable
data class NavigationLinks(
    val googleMaps: String,
    val appleMaps: String,
    val waze: String,
)

@Serializable
data class PlaceView(
    val id: String,
    val name: String,
    val privacy: PlacePrivacy,
    val addressHidden: Boolean,
    val formattedAddress: String? = null,
    val latitude: Double? = null,
    val longitude: Double? = null,
    val category: String = "other",
    val navigation: NavigationLinks? = null,
)

@Serializable
data class RsvpCounts(
    val going: Int,
    val maybe: Int,
    val notGoing: Int,
)

@Serializable
data class MeetupItem(
    val id: String,
    val groupId: String,
    val title: String,
    val description: String = "",
    val startsAt: String,
    val endsAt: String? = null,
    val status: String,
    val rsvpCounts: RsvpCounts,
    val myRsvp: RsvpStatus? = null,
    val place: PlaceView? = null,
)

@Serializable
data class ProposalItem(
    val id: String,
    val note: String = "",
    val votes: Int,
    val votedByMe: Boolean,
    val place: PlaceView,
)

@Serializable
data class VotingSummary(
    val leaderIds: List<String>,
    val isTie: Boolean,
    val winnerProposalId: String? = null,
)

@Serializable
data class ProposalsResponse(
    val proposals: List<ProposalItem>,
    val summary: VotingSummary,
)

@Serializable
data class FrequentPlaceItem(
    val visitCount: Int,
    val lastVisitedAt: String,
    val place: PlaceView,
)

@Serializable
data class GroupSessionHistoryItem(
    val meetupId: String,
    val originGroupId: String? = null,
    val originGroupName: String? = null,
    val title: String,
    val startsAt: String,
    val status: String,
    val placeName: String? = null,
    val minutesMarkdown: String? = null,
    val groupNotesCount: Int,
    val hasMyPrivateNote: Boolean,
)

@Serializable
data class ModuleCatalogItem(
    val key: String,
    val category: String,
    val namePtBr: String,
    val nameEn: String,
    val descriptionPtBr: String,
    val supportsEntries: Boolean,
    val externalCatalog: String? = null,
)

@Serializable
data class CatalogSearchItem(
    val source: String,
    val externalId: String,
    val title: String,
    val subtitle: String? = null,
    val year: Int? = null,
)

@Serializable
data class CatalogSearchResponse(
    val source: String,
    val query: String,
    val mode: String,
    val items: List<CatalogSearchItem>,
)

@Serializable
data class WinnerStanding(
    val name: String,
    val wins: Int,
    val sources: List<String>,
)

@Serializable
data class ConsolidatedStatsSummary(
    val totalSessions: Int,
    val totalEntries: Int,
    val entriesByModule: Map<String, Int> = emptyMap(),
    val winnersBoard: List<WinnerStanding> = emptyList(),
)

@Serializable
data class GroupRef(
    val id: String,
    val slug: String,
    val name: String,
)

@Serializable
data class GroupMergeSourceInfo(
    val mergeId: String,
    val mergedAt: String,
    val sourceGroupA: GroupRef,
    val sourceGroupB: GroupRef,
    val approvedByAName: String,
    val approvedByBName: String,
)

@Serializable
data class GroupLineageResponse(
    val groupId: String,
    val ancestorGroupIds: List<String> = emptyList(),
    val mergedFrom: GroupMergeSourceInfo? = null,
    val mergedInto: GroupRef? = null,
)

@Serializable
data class MergeProposalItem(
    val id: String,
    val sourceGroupAId: String,
    val sourceGroupAName: String,
    val sourceGroupBId: String,
    val sourceGroupBName: String,
    val newName: String,
    val status: String,
    val resultingGroupId: String? = null,
    val canApprove: Boolean,
)
