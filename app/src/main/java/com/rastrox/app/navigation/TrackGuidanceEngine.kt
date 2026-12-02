package com.rastrox.app.navigation

import kotlin.math.*

/**
 * Offline guidance along an imported track.
 *
 * This module does not calculate a new road/trail route: it measures the user's
 * position against the exact geometry supplied by the route file. A caller
 * should feed fixes from Android Location Services and decide how to present
 * voice/haptic alerts.
 */
data class GeoPoint(val latitude: Double, val longitude: Double) {
    init {
        require(latitude in -90.0..90.0) { "Latitude outside [-90, 90]" }
        require(longitude in -180.0..180.0) { "Longitude outside [-180, 180]" }
    }
}

data class TrackGuidance(
    val distanceFromTrackMeters: Double,
    val distanceRemainingMeters: Double,
    val progress: Double,
    val nearestSegmentIndex: Int,
    val nextPointIndex: Int,
    val bearingToNextPointDegrees: Double?,
    val isOffRoute: Boolean
)

object TrackGuidanceEngine {
    private const val EARTH_RADIUS_METERS = 6_371_008.8

    /**
     * Evaluates a GPS fix against a single ordered track segment.
     * Call separately for each GPX segment; do not join separated segments.
     */
    fun evaluate(
        location: GeoPoint,
        track: List<GeoPoint>,
        offRouteThresholdMeters: Double = 35.0
    ): TrackGuidance? {
        require(offRouteThresholdMeters >= 0.0)
        if (track.size < 2) return null

        val lengths = DoubleArray(track.size - 1) { i -> distance(track[i], track[i + 1]) }
        val cumulative = DoubleArray(track.size)
        for (i in lengths.indices) cumulative[i + 1] = cumulative[i] + lengths[i]
        val total = cumulative.last()
        if (total <= 0.01) return null

        var bestDistance = Double.POSITIVE_INFINITY
        var bestAlong = 0.0
        var bestSegment = 0
        var bestFraction = 0.0

        for (i in 0 until track.lastIndex) {
            val projection = project(location, track[i], track[i + 1])
            if (projection.distanceMeters < bestDistance) {
                bestDistance = projection.distanceMeters
                bestAlong = cumulative[i] + lengths[i] * projection.fraction
                bestSegment = i
                bestFraction = projection.fraction
            }
        }

        val nextIndex = if (bestFraction >= 0.999) {
            (bestSegment + 2).coerceAtMost(track.lastIndex)
        } else {
            (bestSegment + 1).coerceAtMost(track.lastIndex)
        }
        val bearing = if (nextIndex < track.size && distance(location, track[nextIndex]) > 1.0) {
            bearing(location, track[nextIndex])
        } else null

        return TrackGuidance(
            distanceFromTrackMeters = bestDistance,
            distanceRemainingMeters = (total - bestAlong).coerceAtLeast(0.0),
            progress = (bestAlong / total).coerceIn(0.0, 1.0),
            nearestSegmentIndex = bestSegment,
            nextPointIndex = nextIndex,
            bearingToNextPointDegrees = bearing,
            isOffRoute = bestDistance > offRouteThresholdMeters
        )
    }

    fun distance(a: GeoPoint, b: GeoPoint): Double {
        val lat1 = Math.toRadians(a.latitude)
        val lat2 = Math.toRadians(b.latitude)
        val dLat = lat2 - lat1
        val dLon = Math.toRadians(b.longitude - a.longitude)
        val h = sin(dLat / 2).pow(2) + cos(lat1) * cos(lat2) * sin(dLon / 2).pow(2)
        return 2.0 * EARTH_RADIUS_METERS * asin(sqrt(h.coerceIn(0.0, 1.0)))
    }

    fun bearing(from: GeoPoint, to: GeoPoint): Double {
        val lat1 = Math.toRadians(from.latitude)
        val lat2 = Math.toRadians(to.latitude)
        val dLon = Math.toRadians(to.longitude - from.longitude)
        val y = sin(dLon) * cos(lat2)
        val x = cos(lat1) * sin(lat2) - sin(lat1) * cos(lat2) * cos(dLon)
        return (Math.toDegrees(atan2(y, x)) + 360.0) % 360.0
    }

    private data class Projection(val fraction: Double, val distanceMeters: Double)

    /** Local equirectangular projection, accurate enough for short GPS segments. */
    private fun project(point: GeoPoint, start: GeoPoint, end: GeoPoint): Projection {
        val referenceLat = Math.toRadians((start.latitude + end.latitude + point.latitude) / 3.0)
        val metersPerDegreeLat = 111_132.0
        val metersPerDegreeLon = 111_320.0 * cos(referenceLat)
        val ax = (start.longitude - point.longitude) * metersPerDegreeLon
        val ay = (start.latitude - point.latitude) * metersPerDegreeLat
        val bx = (end.longitude - point.longitude) * metersPerDegreeLon
        val by = (end.latitude - point.latitude) * metersPerDegreeLat
        val dx = bx - ax
        val dy = by - ay
        val denominator = dx * dx + dy * dy
        val fraction = if (denominator <= 1e-9) 0.0 else (-(ax * dx + ay * dy) / denominator).coerceIn(0.0, 1.0)
        val nearestX = ax + fraction * dx
        val nearestY = ay + fraction * dy
        return Projection(fraction, hypot(nearestX, nearestY))
    }
}
