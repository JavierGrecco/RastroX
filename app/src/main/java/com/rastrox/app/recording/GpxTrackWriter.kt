package com.rastrox.app.recording

import java.io.File
import java.io.FileOutputStream
import java.nio.charset.StandardCharsets
import java.time.Instant
import java.util.Locale

/**
 * Appends GPX 1.1 directly to disk so a long recording does not depend on RAM.
 * Pause/resume creates separate trkseg elements instead of drawing a false link.
 */
class GpxTrackWriter(private val file: File) {
    private var segmentOpen = false
    private var finished = false

    fun create(trackName: String) {
        require(trackName.isNotBlank()) { "El nombre de la grabación no puede estar vacío" }
        check(file.parentFile?.exists() == true || file.parentFile?.mkdirs() == true) {
            "No se pudo crear la carpeta de recorridos"
        }
        file.outputStream().bufferedWriter(StandardCharsets.UTF_8).use { output ->
            output.write("""<?xml version="1.0" encoding="UTF-8"?>""")
            output.write("\n")
            output.write(
                """<gpx version="1.1" creator="RastroX" xmlns="http://www.topografix.com/GPX/1/1">"""
            )
            output.write("\n<trk>\n<name>")
            output.write(escapeXml(trackName))
            output.write("</name>\n")
        }
        beginSegment()
    }

    /** Reconnects a writer to a file after Android recreates the sticky service. */
    fun attachExisting(openSegment: Boolean) {
        require(file.isFile) { "No existe el archivo de la grabación" }
        segmentOpen = openSegment
        finished = false
    }

    fun beginSegment() {
        check(!finished) { "La grabación ya fue finalizada" }
        if (segmentOpen) return
        append("<trkseg>\n")
        segmentOpen = true
    }

    fun appendPoint(
        latitude: Double,
        longitude: Double,
        elevationMeters: Double?,
        recordedAt: Instant
    ) {
        check(!finished) { "La grabación ya fue finalizada" }
        check(segmentOpen) { "La grabación está pausada" }
        require(latitude.isFinite() && latitude in -90.0..90.0) {
            "Latitud fuera de rango"
        }
        require(longitude.isFinite() && longitude in -180.0..180.0) {
            "Longitud fuera de rango"
        }

        val point = buildString {
            append("<trkpt lat=\"")
            append(String.format(Locale.US, "%.7f", latitude))
            append("\" lon=\"")
            append(String.format(Locale.US, "%.7f", longitude))
            append("\">")
            if (elevationMeters != null && elevationMeters.isFinite()) {
                append("<ele>")
                append(String.format(Locale.US, "%.2f", elevationMeters))
                append("</ele>")
            }
            append("<time>")
            append(recordedAt.toString())
            append("</time></trkpt>\n")
        }
        append(point)
    }

    fun closeSegment() {
        if (!segmentOpen || finished) return
        append("</trkseg>\n")
        segmentOpen = false
    }

    fun finish() {
        if (finished) return
        closeSegment()
        append("</trk>\n</gpx>\n")
        finished = true
    }

    fun isSegmentOpen(): Boolean = segmentOpen

    private fun append(value: String) {
        FileOutputStream(file, true).bufferedWriter(StandardCharsets.UTF_8).use { output ->
            output.write(value)
            output.flush()
        }
    }

    private fun escapeXml(value: String): String = buildString {
        value.forEach { character ->
            when (character) {
                '&' -> append("&amp;")
                '<' -> append("&lt;")
                '>' -> append("&gt;")
                '"' -> append("&quot;")
                '\'' -> append("&apos;")
                else -> append(character)
            }
        }
    }
}
