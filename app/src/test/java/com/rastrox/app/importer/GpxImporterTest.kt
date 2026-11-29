package com.rastrox.app.importer

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.ByteArrayInputStream

class GpxImporterTest {
    @Test
    fun parsesNamespacedTrackWaypointsAndMetadata() {
        val xml = """
            <?xml version="1.0" encoding="UTF-8"?>
            <gpx version="1.1" creator="RastroX" xmlns="http://www.topografix.com/GPX/1/1">
              <metadata>
                <name>Sendero de prueba</name>
                <desc>Archivo de ejemplo</desc>
              </metadata>
              <wpt lat="-27.362" lon="-55.900">
                <name>Mirador</name><type>viewpoint</type><desc>Vista del valle</desc>
              </wpt>
              <trk>
                <name>Vuelta</name>
                <trkseg>
                  <trkpt lat="-27.360" lon="-55.900">
                    <ele>210.5</ele><time>2026-01-02T03:04:05Z</time>
                  </trkpt>
                  <trkpt lat="-27.361" lon="-55.901"><ele>214</ele></trkpt>
                </trkseg>
              </trk>
            </gpx>
        """.trimIndent()

        val document = GpxImporter.parse(ByteArrayInputStream(xml.toByteArray()))

        assertEquals("Sendero de prueba", document.name)
        assertEquals("Archivo de ejemplo", document.description)
        assertEquals(1, document.tracks.size)
        assertEquals("Vuelta", document.tracks.first().name)
        assertEquals(1, document.segmentCount)
        assertEquals(2, document.pointCount - document.waypoints.size)
        assertEquals(1, document.waypoints.size)
        assertEquals("Mirador", document.waypoints.first().name)
        assertEquals("viewpoint", document.waypoints.first().type)
        assertEquals(210.5, document.tracks.first().segments.first().points.first().elevationMeters!!, 0.001)
        assertEquals("2026-01-02T03:04:05Z", document.tracks.first().segments.first().points.first().recordedAt.toString())
    }

    @Test
    fun keepsSeparateTrackSegmentsAndDoesNotMeasureTheGap() {
        val xml = """
            <gpx version="1.1" creator="test">
              <trk><name>Dos sectores</name>
                <trkseg>
                  <trkpt lat="0.0" lon="0.0"/>
                  <trkpt lat="0.0" lon="0.01"/>
                </trkseg>
                <trkseg>
                  <trkpt lat="10.0" lon="10.0"/>
                  <trkpt lat="10.0" lon="10.01"/>
                </trkseg>
              </trk>
            </gpx>
        """.trimIndent()

        val document = GpxImporter.parse(ByteArrayInputStream(xml.toByteArray()))

        assertEquals(2, document.tracks.single().segments.size)
        assertEquals(4, document.pointCount)
        assertTrue(document.totalDistanceMeters in 2_100.0..2_300.0)
        assertFalse(document.totalDistanceMeters > 100_000.0)
    }

    @Test
    fun parsesRoutePointsSeparatelyFromTrackSegments() {
        val xml = """
            <gpx version="1.1" creator="test">
              <rte><name>Ruta planificada</name>
                <rtept lat="-27.0" lon="-55.0"/>
                <rtept lat="-27.001" lon="-55.001"/>
              </rte>
            </gpx>
        """.trimIndent()

        val document = GpxImporter.parse(ByteArrayInputStream(xml.toByteArray()))

        assertEquals(1, document.routes.size)
        assertEquals("Ruta planificada", document.routes.single().name)
        assertEquals(2, document.routes.single().points.size)
        assertTrue(document.totalDistanceMeters > 100.0)
    }

    @Test(expected = IllegalArgumentException::class)
    fun rejectsInvalidCoordinates() {
        val xml = """<gpx version="1.1"><wpt lat="91" lon="0"/></gpx>"""
        GpxImporter.parse(ByteArrayInputStream(xml.toByteArray()))
    }

    @Test(expected = IllegalArgumentException::class)
    fun rejectsDocumentsWithDoctype() {
        val xml = """<!DOCTYPE gpx [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><gpx version="1.1"><name>&xxe;</name></gpx>"""
        GpxImporter.parse(ByteArrayInputStream(xml.toByteArray()))
    }

    @Test(expected = IllegalArgumentException::class)
    fun rejectsOversizedFiles() {
        val xml = """<gpx version="1.1"><name>Un archivo que supera el límite</name></gpx>"""
        GpxImporter.parse(ByteArrayInputStream(xml.toByteArray()), maxBytes = 10)
    }

    @Test(expected = IllegalArgumentException::class)
    fun rejectsNonGpxXml() {
        val xml = """<kml><Document/></kml>"""
        GpxImporter.parse(ByteArrayInputStream(xml.toByteArray()))
    }
}
