package com.rastrox.app.places

import com.rastrox.app.navigation.GeoPoint
import java.net.URLDecoder
import java.nio.charset.StandardCharsets

data class SharedCoordinates(
    val latitude: Double,
    val longitude: Double
)

/**
 * Extracts explicit coordinates from common geo: and Google Maps share formats.
 * It deliberately does not resolve shortened URLs or geocode text addresses.
 */
object SharedLocationParser {
    private val geoPattern = Regex(
        "geo:([+-]?\\d+(?:\\.\\d+)?),\\s*([+-]?\\d+(?:\\.\\d+)?)",
        RegexOption.IGNORE_CASE
    )
    private val googleDataPattern = Regex(
        "!3d([+-]?\\d+(?:\\.\\d+)?)!4d([+-]?\\d+(?:\\.\\d+)?)",
        RegexOption.IGNORE_CASE
    )
    private val mapAtPattern = Regex(
        "@([+-]?\\d+(?:\\.\\d+)?),\\s*([+-]?\\d+(?:\\.\\d+)?)"
    )
    private val queryPattern = Regex(
        "(?:[?&](?:q|query|ll|center|destination)=)([+-]?\\d+(?:\\.\\d+)?),\\s*([+-]?\\d+(?:\\.\\d+)?)",
        RegexOption.IGNORE_CASE
    )
    private val latLonPattern = Regex(
        "(?:lat|latitude)=([+-]?\\d+(?:\\.\\d+)?)[^#&]*?(?:lon|lng|longitude)=([+-]?\\d+(?:\\.\\d+)?)",
        RegexOption.IGNORE_CASE
    )
    private val lonLatPattern = Regex(
        "(?:lon|lng|longitude)=([+-]?\\d+(?:\\.\\d+)?)[^#&]*?(?:lat|latitude)=([+-]?\\d+(?:\\.\\d+)?)",
        RegexOption.IGNORE_CASE
    )
    private val decimalPairPattern = Regex(
        "(?<![\\d.])([+-]?\\d{1,2}\\.\\d{3,})\\s*,\\s*([+-]?\\d{1,3}\\.\\d{3,})(?![\\d.])"
    )

    fun parse(value: String?): SharedCoordinates? {
        if (value.isNullOrBlank()) return null
        val decoded = runCatching {
            URLDecoder.decode(value.replace("+", "%2B"), StandardCharsets.UTF_8.name())
        }.getOrDefault(value)
            .replace("%2C", ",", ignoreCase = true)

        val candidates = listOf(
            geoPattern.find(decoded),
            googleDataPattern.find(decoded),
            mapAtPattern.find(decoded),
            queryPattern.find(decoded),
            latLonPattern.find(decoded),
            lonLatPattern.find(decoded)?.let { match ->
                // The longitude is group 1 in this pattern and latitude is group 2.
                match
            },
            decimalPairPattern.find(decoded)
        )

        for ((index, match) in candidates.withIndex()) {
            if (match == null) continue
            val latitude = if (index == 5) match.groupValues[2].toDoubleOrNull()
                else match.groupValues[1].toDoubleOrNull()
            val longitude = if (index == 5) match.groupValues[1].toDoubleOrNull()
                else match.groupValues[2].toDoubleOrNull()
            if (latitude == null || longitude == null) continue
            if (!latitude.isFinite() || !longitude.isFinite()) continue
            if (latitude !in -90.0..90.0 || longitude !in -180.0..180.0) continue
            return SharedCoordinates(latitude, longitude)
        }
        return null
    }
}
