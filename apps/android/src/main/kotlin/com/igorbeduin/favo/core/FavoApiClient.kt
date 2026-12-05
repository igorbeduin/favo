package com.igorbeduin.favo.core

import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.time.Duration

/**
 * Cliente HTTP Kotlin (paridade v1/v2 com `contracts/openapi.yaml`, timeouts e compressão).
 */
class FavoApiClient(
    private val baseUrl: String,
    private val httpClient: HttpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build(),
) {
    private val json = Json { ignoreUnknownKeys = true }
    @Volatile
    private var bearerToken: String? = null

    fun setBearerToken(token: String?) {
        bearerToken = token
    }

    private inline fun <reified T> request(method: String, path: String, jsonBody: String? = null): T {
        val normalizedBase = baseUrl.trimEnd('/')
        val builder = HttpRequest.newBuilder()
            .uri(URI.create("$normalizedBase$path"))
            .timeout(Duration.ofSeconds(15))
            .header("Accept", "application/json")
            .header("Accept-Encoding", "gzip")

        bearerToken?.let { builder.header("Authorization", "Bearer $it") }

        if (jsonBody != null) {
            builder.header("Content-Type", "application/json")
            builder.method(method, HttpRequest.BodyPublishers.ofString(jsonBody))
        } else {
            builder.method(method, HttpRequest.BodyPublishers.noBody())
        }

        val response = httpClient.send(builder.build(), HttpResponse.BodyHandlers.ofString())
        if (response.statusCode() !in 200..299) {
            throw IllegalStateException("Favo API HTTP ${response.statusCode()}: ${response.body()}")
        }
        return json.decodeFromString(response.body())
    }

    @Serializable
    private data class LoginPayload(val email: String, val password: String)

    @Serializable
    private data class GroupsWrapper(val groups: List<GroupSummary>)

    @Serializable
    private data class MeetupsWrapper(val meetups: List<MeetupItem>)

    @Serializable
    private data class FrequentPlacesWrapper(val places: List<FrequentPlaceItem>)

    @Serializable
    private data class HistoryWrapper(val sessions: List<GroupSessionHistoryItem>)

    @Serializable
    private data class ModulesCatalogWrapper(val modules: List<ModuleCatalogItem>)

    @Serializable
    private data class UpdateModulesPayload(val enabledModules: List<String>)

    @Serializable
    private data class UpdateModulesResponse(val enabledModules: List<String>)

    @Serializable
    private data class StatsWrapper(val stats: ConsolidatedStatsSummary)

    @Serializable
    private data class MergeProposalsWrapper(val proposals: List<MergeProposalItem>)

    fun login(email: String, password: String): AuthResponse {
        val res: AuthResponse = request("POST", "/v1/auth/login", json.encodeToString(LoginPayload(email, password)))
        bearerToken = res.token
        return res
    }

    fun fetchMe(): UserProfile = request("GET", "/v1/me")
    fun listFriends(): FriendListResponse = request("GET", "/v1/friends")
    fun listGroups(): List<GroupSummary> = request<GroupsWrapper>("GET", "/v1/groups").groups
    fun listMeetups(groupId: String): List<MeetupItem> =
        request<MeetupsWrapper>("GET", "/v1/groups/$groupId/meetups").meetups
    fun listProposals(meetupId: String): ProposalsResponse =
        request("GET", "/v1/meetups/$meetupId/proposals")
    fun listFrequentPlaces(groupId: String? = null): List<FrequentPlaceItem> {
        val path = if (groupId != null) "/v1/groups/$groupId/places/frequent" else "/v1/places/frequent"
        return request<FrequentPlacesWrapper>("GET", path).places
    }
    fun listGroupHistory(groupId: String): List<GroupSessionHistoryItem> =
        request<HistoryWrapper>("GET", "/v1/groups/$groupId/history").sessions
    fun fetchModulesCatalog(): List<ModuleCatalogItem> =
        request<ModulesCatalogWrapper>("GET", "/v1/modules/catalog").modules
    fun updateGroupModules(groupId: String, enabledModules: List<String>): List<String> =
        request<UpdateModulesResponse>(
            "PATCH",
            "/v1/groups/$groupId/modules",
            json.encodeToString(UpdateModulesPayload(enabledModules)),
        ).enabledModules
    fun fetchGroupStats(groupId: String): ConsolidatedStatsSummary =
        request<StatsWrapper>("GET", "/v1/groups/$groupId/stats").stats
    fun searchExternalCatalog(source: String, query: String): CatalogSearchResponse =
        request("GET", "/v1/catalog/search?source=$source&q=${java.net.URLEncoder.encode(query, Charsets.UTF_8)}")
    fun listMergeProposals(): List<MergeProposalItem> =
        request<MergeProposalsWrapper>("GET", "/v1/groups/merge-proposals").proposals
    fun fetchGroupLineage(groupId: String): GroupLineageResponse =
        request("GET", "/v1/groups/$groupId/lineage")
}
