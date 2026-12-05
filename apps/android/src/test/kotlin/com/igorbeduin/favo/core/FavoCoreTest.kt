package com.igorbeduin.favo.core

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class FavoCoreTest {
    @Test
    fun buildsGoogleAppleAndWazeDeepLinks() {
        val links = FavoMapNavigation.buildLinks(-15.793889, -47.882778, "Bar Central")
        assertTrue(links.googleMaps.contains("-15.793889,-47.882778"))
        assertTrue(links.appleMaps.contains("ll=-15.793889,-47.882778"))
        assertEquals("https://waze.com/ul?ll=-15.793889,-47.882778&navigate=yes", links.waze)
    }
}
