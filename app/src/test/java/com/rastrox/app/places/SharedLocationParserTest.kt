package com.rastrox.app.places

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class SharedLocationParserTest {
    @Test
    fun parsesGeoUri() {
        val result = SharedLocationParser.parse("geo:-27.3621,-55.9002")
        assertEquals(-27.3621, result!!.latitude, 0.000001)
        assertEquals(-55.9002, result.longitude, 0.000001)
    }

    @Test
    fun parsesGoogleMapsAtCoordinates() {
        val result = SharedLocationParser.parse(
            "https://www.google.com/maps/@-27.3621,-55.9002,15z"
        )
        assertEquals(-27.3621, result!!.latitude, 0.000001)
        assertEquals(-55.9002, result.longitude, 0.000001)
    }

    @Test
    fun parsesGoogleMapsPlaceCoordinates() {
        val result = SharedLocationParser.parse(
            "https://www.google.com/maps/place/Waterfall/data=!3m1!4b1!4m6!3m5!1s0x0!8m2!3d-27.3621!4d-55.9002"
        )
        assertEquals(-27.3621, result!!.latitude, 0.000001)
        assertEquals(-55.9002, result.longitude, 0.000001)
    }

    @Test
    fun parsesQueryCoordinatesEncodedInUrl() {
        val result = SharedLocationParser.parse(
            "https://maps.google.com/?q=-27.3621%2C-55.9002"
        )
        assertEquals(-27.3621, result!!.latitude, 0.000001)
        assertEquals(-55.9002, result.longitude, 0.000001)
    }

    @Test
    fun rejectsOutOfRangeCoordinates() {
        assertNull(SharedLocationParser.parse("geo:91.0,0.0"))
        assertNull(SharedLocationParser.parse("geo:0.0,181.0"))
    }

    @Test
    fun doesNotGuessCoordinatesFromShortLinksOrPlaceNames() {
        assertNull(SharedLocationParser.parse("https://maps.app.goo.gl/abcdef"))
        assertNull(SharedLocationParser.parse("Camping junto al arroyo"))
    }
}
