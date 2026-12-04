package com.igorbeduin.favo.core

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Modelos Kotlin espelhando `contracts/openapi.yaml` (ADR 001).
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
enum class PlacePrivacy {
    @SerialName("public") PUBLIC,
    @SerialName("private") PRIVATE,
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
