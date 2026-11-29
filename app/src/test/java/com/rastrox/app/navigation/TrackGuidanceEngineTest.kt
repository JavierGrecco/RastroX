package com.rastrox.app.navigation

import org.junit.Assert.*
import org.junit.Test

class TrackGuidanceEngineTest {
    private val eastboundTrack = listOf(
        GeoPoint(0.0, 0.0),
        GeoPoint(0.0, 0.01),
        GeoPoint(0.0, 0.02)
    )

    @Test fun locationOnTrackHasNearZeroCrossTrackDistance() {
        val result = TrackGuidanceEngine.evaluate(GeoPoint(0.0, 0.005), eastboundTrack)!!
        assertTrue(result.distanceFromTrackMeters < 1.0)
        assertFalse(result.isOffRoute)
        assertEquals(0.25, result.progress, 0.02)
    }

    @Test fun locationAwayFromTrackIsMarkedOffRoute() {
        val result = TrackGuidanceEngine.evaluate(GeoPoint(0.001, 0.005), eastboundTrack)!!
        assertTrue(result.distanceFromTrackMeters > 100.0)
        assertTrue(result.isOffRoute)
    }

    @Test fun remainingDistanceDecreasesAlongTrack() {
        val early = TrackGuidanceEngine.evaluate(GeoPoint(0.0, 0.002), eastboundTrack)!!
        val late = TrackGuidanceEngine.evaluate(GeoPoint(0.0, 0.018), eastboundTrack)!!
        assertTrue(early.distanceRemainingMeters > late.distanceRemainingMeters)
        assertTrue(early.progress < late.progress)
    }

    @Test fun emptyAndSinglePointTracksReturnNull() {
        assertNull(TrackGuidanceEngine.evaluate(GeoPoint(0.0, 0.0), emptyList()))
        assertNull(TrackGuidanceEngine.evaluate(GeoPoint(0.0, 0.0), listOf(GeoPoint(0.0, 0.0))))
    }

    @Test fun distanceAndBearingAreSane() {
        val a = GeoPoint(0.0, 0.0)
        val b = GeoPoint(0.0, 0.01)
        assertTrue(TrackGuidanceEngine.distance(a, b) in 1_100.0..1_120.0)
        assertEquals(90.0, TrackGuidanceEngine.bearing(a, b), 0.1)
    }
}
