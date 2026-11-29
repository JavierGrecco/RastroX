package com.rastrox.app.importer

import com.rastrox.app.navigation.GeoPoint
import com.rastrox.app.navigation.TrackGuidanceEngine
import org.w3c.dom.Element
import org.w3c.dom.Node
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.time.Instant
import javax.xml.XMLConstants
import javax.xml.parsers.DocumentBuilderFactory

data class GpxPoint(
    val coordinate: GeoPoint,
    val elevationMeters: Double?,
    val recordedAt: Instant?
)

data class GpxSegment(val points: List<GpxPoint>)

data class GpxTrack(
    val name: String?,
    val segments: List<GpxSegment>
)

data class GpxRoute(
    val name: String?,
    val points: List<GpxPoint>
)

data class GpxWaypoint(
    val name: String?,
    val description: String?,
    val type: String?,
    val point: GpxPoint
)

data class GpxDocument(
    val name: String?,
    val description: String?,
    val tracks: List<GpxTrack>,
    val routes: List<GpxRoute>,
    val waypoints: List<GpxWaypoint>
) {
    val segmentCount: Int
        get() = tracks.sumOf { track -> track.segments.size }

    val pointCount: Int
        get() = tracks.sumOf { track -> track.segments.sumOf { it.points.size } } +
            routes.sumOf { it.points.size } + waypoints.size

    /**
     * Sums each GPX segment independently. It deliberately never measures
     * the gap between separate segments or separate tracks.
     */
    val totalDistanceMeters: Double
        get() {
            val trackDistance = tracks.sumOf { track ->
                track.segments.sumOf { segment -> pathDistance(segment.points) }
            }
            val routeDistance = routes.sumOf { route -> pathDistance(route.points) }
            return trackDistance + routeDistance
        }

    private fun pathDistance(points: List<GpxPoint>): Double =
        points.zipWithNext().sumOf { (a, b) ->
            TrackGuidanceEngine.distance(a.coordinate, b.coordinate)
        }
}

/**
 * Small, dependency-free GPX 1.0/1.1 importer.
 *
 * The original file should be retained by the caller. This parser extracts
 * track segments, routes and waypoints without joining separate GPX segments.
 */
object GpxImporter {
    const val DEFAULT_MAX_BYTES = 25 * 1024 * 1024

    fun parse(
        input: InputStream,
        maxBytes: Int = DEFAULT_MAX_BYTES
    ): GpxDocument {
        require(maxBytes > 0) { "maxBytes debe ser mayor que cero" }

        val bytes = readBounded(input, maxBytes)
        require(bytes.isNotEmpty()) { "El archivo GPX está vacío" }

        val factory = secureDocumentBuilderFactory()
        val xmlDocument = try {
            factory.newDocumentBuilder().parse(ByteArrayInputStream(bytes))
        } catch (exception: Exception) {
            throw IllegalArgumentException("El archivo GPX no es XML válido o no es seguro", exception)
        }

        val root = xmlDocument.documentElement
        require(root.localTagName() == "gpx") { "El documento XML no tiene una raíz GPX" }

        val metadata = root.childElements("metadata").firstOrNull()
        val documentName = metadata?.childText("name") ?: root.childText("name")
        val documentDescription =
            metadata?.childText("desc") ?: root.childText("desc")

        val tracks = root.childElements("trk").map { trackElement ->
            val segments = trackElement.childElements("trkseg").mapNotNull { segmentElement ->
                val points = segmentElement.childElements("trkpt").map(::parsePoint)
                if (points.isEmpty()) null else GpxSegment(points)
            }
            GpxTrack(
                name = trackElement.childText("name"),
                segments = segments
            )
        }

        val routes = root.childElements("rte").map { routeElement ->
            GpxRoute(
                name = routeElement.childText("name"),
                points = routeElement.childElements("rtept").map(::parsePoint)
            )
        }

        val waypoints = root.childElements("wpt").map { waypointElement ->
            GpxWaypoint(
                name = waypointElement.childText("name"),
                description = waypointElement.childText("desc"),
                type = waypointElement.childText("type"),
                point = parsePoint(waypointElement)
            )
        }

        return GpxDocument(
            name = documentName?.takeIf { it.isNotBlank() },
            description = documentDescription?.takeIf { it.isNotBlank() },
            tracks = tracks,
            routes = routes,
            waypoints = waypoints
        )
    }

    private fun secureDocumentBuilderFactory(): DocumentBuilderFactory {
        val factory = DocumentBuilderFactory.newInstance()
        factory.isNamespaceAware = true
        factory.isXIncludeAware = false
        factory.isExpandEntityReferences = false

        // Fail closed when the XML implementation cannot disable DTD/entity
        // processing. GPX does not require DTDs or external entities.
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true)
        factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true)
        factory.setFeature("http://xml.org/sax/features/external-general-entities", false)
        factory.setFeature("http://xml.org/sax/features/external-parameter-entities", false)
        factory.setFeature("http://apache.org/xml/features/nonvalidating/load-external-dtd", false)

        // Some Android XML providers do not expose these optional attributes.
        runCatching { factory.setAttribute("http://javax.xml.XMLConstants/property/accessExternalDTD", "") }
        runCatching { factory.setAttribute("http://javax.xml.XMLConstants/property/accessExternalSchema", "") }
        return factory
    }

    private fun readBounded(input: InputStream, maxBytes: Int): ByteArray {
        val output = ByteArrayOutputStream(minOf(maxBytes, 8 * 1024))
        val buffer = ByteArray(8 * 1024)
        var total = 0

        while (true) {
            val count = input.read(buffer)
            if (count < 0) break
            total += count
            require(total <= maxBytes) {
                "El archivo supera el límite de " + maxBytes + " bytes"
            }
            output.write(buffer, 0, count)
        }
        return output.toByteArray()
    }

    private fun parsePoint(element: Element): GpxPoint {
        val latitude = element.getAttribute("lat").toDoubleOrNull()
            ?: throw IllegalArgumentException("Un punto GPX no tiene latitud válida")
        val longitude = element.getAttribute("lon").toDoubleOrNull()
            ?: throw IllegalArgumentException("Un punto GPX no tiene longitud válida")

        val coordinate = try {
            GeoPoint(latitude, longitude)
        } catch (exception: IllegalArgumentException) {
            throw IllegalArgumentException("Un punto GPX tiene coordenadas fuera de rango", exception)
        }

        val elevation = element.childText("ele")?.toDoubleOrNull()
            ?.takeIf { it.isFinite() }
        val timestamp = element.childText("time")?.let { value ->
            runCatching { Instant.parse(value) }.getOrNull()
        }

        return GpxPoint(
            coordinate = coordinate,
            elevationMeters = elevation,
            recordedAt = timestamp
        )
    }

    private fun Element.childElements(expectedName: String): List<Element> {
        val result = mutableListOf<Element>()
        val children = childNodes
        for (index in 0 until children.length) {
            val node = children.item(index)
            if (node.nodeType == Node.ELEMENT_NODE && (node as Element).localTagName() == expectedName) {
                result += node as Element
            }
        }
        return result
    }

    private fun Element.childText(expectedName: String): String? =
        childElements(expectedName).firstOrNull()?.textContent?.trim()
            ?.takeIf { it.isNotEmpty() }

    private fun Element.localTagName(): String =
        (localName ?: tagName.substringAfter(':')).lowercase()
}
