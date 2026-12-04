package com.igorbeduin.favo.core

import java.net.URLEncoder
import java.nio.charset.StandardCharsets
import java.util.Locale

/**
 * Construtor Android de deep links de mapas (ADR 002): Google Maps, Waze e fallback Apple Maps.
 */
object FavoMapNavigation {
    fun buildLinks(latitude: Double, longitude: Double, label: String? = null): NavigationLinks {
        val lat = String.format(Locale.US, "%.6f", latitude)
        val lng = String.format(Locale.US, "%.6f", longitude)
        val encodedLabel = label?.takeIf { it.isNotBlank() }?.let {
            URLEncoder.encode(it, StandardCharsets.UTF_8.name())
        }

        val googleMaps = "https://www.google.com/maps/search/?api=1&query=$lat,$lng"
        val appleMaps = if (encodedLabel != null) {
            "https://maps.apple.com/?ll=$lat,$lng&q=$encodedLabel"
        } else {
            "https://maps.apple.com/?ll=$lat,$lng"
        }
        val waze = "https://waze.com/ul?ll=$lat,$lng&navigate=yes"

        return NavigationLinks(googleMaps = googleMaps, appleMaps = appleMaps, waze = waze)
    }
}
