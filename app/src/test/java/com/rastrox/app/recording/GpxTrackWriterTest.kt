package com.rastrox.app.recording

import com.rastrox.app.importer.GpxImporter
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.time.Instant

class GpxTrackWriterTest {
    @Test
    fun writesValidTrackAndKeepsPauseResumeAsSeparateSegments() {
        val file = File.createTempFile("rastrox-recording-", ".gpx")
        try {
            val writer = GpxTrackWriter(file)
            writer.create("Salida <Norte> & río")
            writer.appendPoint(-27.3621, -55.9002, 210.5, Instant.parse("2026-11-29T18:00:00Z"))
            writer.appendPoint(-27.3631, -55.9012, null, Instant.parse("2026-11-29T18:00:05Z"))
            writer.closeSegment()
            writer.beginSegment()
            writer.appendPoint(-27.3641, -55.9022, 215.0, Instant.parse("2026-11-29T18:01:00Z"))
            writer.finish()

            val document = file.inputStream().use { GpxImporter.parse(it) }
            assertEquals("Salida <Norte> & río", document.tracks.single().name)
            assertEquals(2, document.tracks.single().segments.size)
            assertEquals(3, document.pointCount)
            assertTrue(document.totalDistanceMeters > 200.0)
        } finally {
            file.delete()
        }
    }

    @Test
    fun canAttachToAnOpenSegmentAndFinishAfterServiceRestart() {
        val file = File.createTempFile("rastrox-recording-recovery-", ".gpx")
        try {
            val writer = GpxTrackWriter(file)
            writer.create("Recuperación")
            writer.appendPoint(-27.0, -55.0, null, Instant.parse("2026-11-29T18:00:00Z"))

            val recovered = GpxTrackWriter(file)
            recovered.attachExisting(openSegment = true)
            recovered.appendPoint(-27.001, -55.001, null, Instant.parse("2026-11-29T18:00:10Z"))
            recovered.finish()

            val document = file.inputStream().use { GpxImporter.parse(it) }
            assertEquals(1, document.tracks.single().segments.size)
            assertEquals(2, document.pointCount)
        } finally {
            file.delete()
        }
    }
}
