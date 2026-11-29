package com.rastrox.app.maps

import android.app.Activity
import android.os.Bundle
import android.view.Gravity
import android.content.Intent
import android.net.Uri
import android.view.ViewGroup
import android.widget.FrameLayout
import android.widget.Toast
import android.widget.TextView
import com.rastrox.app.importer.GpxDocument
import com.rastrox.app.library.LocalRouteLibrary
import org.mapsforge.core.graphics.Style
import org.mapsforge.core.model.LatLong
import org.mapsforge.map.android.graphics.AndroidGraphicFactory
import org.mapsforge.map.android.util.AndroidUtil
import org.mapsforge.map.android.view.MapView
import org.mapsforge.map.layer.cache.TileCache
import org.mapsforge.map.layer.overlay.Polyline
import org.mapsforge.map.layer.renderer.TileRendererLayer
import org.mapsforge.map.reader.MapFile
import org.mapsforge.map.rendertheme.internal.MapsforgeThemes
import java.io.File

class OfflineMapActivity : Activity() {
    private var mapView: MapView? = null
    private var mapFile: MapFile? = null
    private var tileRendererLayer: TileRendererLayer? = null
    private var tileCache: TileCache? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val mapId = intent.getStringExtra(EXTRA_MAP_ID)
        if (mapId.isNullOrBlank()) {
            fail("No se indicó qué mapa abrir")
            return
        }

        val file = LocalMapLibrary(this).getMapFile(mapId)
        if (file == null) {
            fail("El mapa no está disponible en este dispositivo")
            return
        }

        val root = FrameLayout(this)
        val view = MapView(this)
        mapView = view
        root.addView(
            view,
            FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        )
        val attribution = TextView(this).apply {
            text = "© OpenStreetMap contributors"
            textSize = 12f
            setTextColor(0xFF26362F.toInt())
            setBackgroundColor(0xDDF5F6F1.toInt())
            setPadding(12, 8, 12, 8)
            setOnClickListener {
                runCatching {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.openstreetmap.org/copyright")))
                }
            }
        }
        val attributionParams = FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT,
            Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
        )
        root.addView(attribution, attributionParams)
        setContentView(root)

        try {
            openMap(file, intent.getStringExtra(EXTRA_ROUTE_ID))
        } catch (exception: Exception) {
            fail("No se pudo abrir el mapa: " + (exception.message ?: "archivo inválido"))
        }
    }

    private fun openMap(file: File, routeId: String?) {
        val view = requireNotNull(mapView)
        val store = MapFile(file)
        mapFile = store

        view.mapScaleBar.isVisible = true
        view.setBuiltInZoomControls(true)

        val cache = AndroidUtil.createTileCache(
            this,
            "rastrox-" + file.nameWithoutExtension,
            view.model.displayModel.tileSize,
            1f,
            view.model.frameBufferModel.overdrawFactor
        )
        tileCache = cache

        val renderer = TileRendererLayer(
            cache,
            store,
            view.model.mapViewPosition,
            AndroidGraphicFactory.INSTANCE
        )
        renderer.setXmlRenderTheme(MapsforgeThemes.MOTORIDER)
        tileRendererLayer = renderer
        view.layerManager.layers.add(renderer)

        val route = routeId?.let { LocalRouteLibrary(this).loadDocument(it) }
        addTrackOverlays(view, route)

        val firstRoutePoint = route?.firstCoordinate()
        val center = firstRoutePoint?.let { LatLong(it.latitude, it.longitude) }
            ?: store.startPosition()
            ?: store.boundingBox().centerPoint
        val preferredZoom = store.startZoomLevel() ?: 12.toByte()

        view.setCenter(center)
        view.setZoomLevel(if (route != null) 14.toByte() else preferredZoom)
        view.layerManager.redrawLayers()
    }

    private fun addTrackOverlays(view: MapView, document: GpxDocument?) {
        if (document == null) return

        val graphicFactory = AndroidGraphicFactory.INSTANCE
        document.tracks.forEach { track ->
            track.segments.forEach { segment ->
                addLine(view, segment.points.map {
                    LatLong(it.coordinate.latitude, it.coordinate.longitude)
                })
            }
        }
        document.routes.forEach { route ->
            addLine(view, route.points.map {
                LatLong(it.coordinate.latitude, it.coordinate.longitude)
            })
        }
    }

    private fun addLine(view: MapView, points: List<LatLong>) {
        if (points.size < 2) return
        val graphicFactory = AndroidGraphicFactory.INSTANCE
        val paint = graphicFactory.createPaint()
        paint.setColor(0xFF16A06D.toInt())
        paint.setStrokeWidth(6f)
        paint.setStyle(Style.STROKE)
        val line = Polyline(paint, graphicFactory)
        line.addPoints(points)
        view.layerManager.layers.add(line)
    }

    private fun GpxDocument.firstCoordinate() =
        tracks.asSequence()
            .flatMap { it.segments.asSequence() }
            .flatMap { it.points.asSequence() }
            .firstOrNull()
            ?.coordinate
            ?: routes.firstOrNull()?.points?.firstOrNull()?.coordinate

    private fun fail(message: String) {
        Toast.makeText(this, message, Toast.LENGTH_LONG).show()
        finish()
    }

    override fun onDestroy() {
        mapView?.destroyAll()
        tileRendererLayer = null
        tileCache = null
        mapFile?.close()
        mapFile = null
        super.onDestroy()
    }

    companion object {
        const val EXTRA_MAP_ID = "com.rastrox.app.maps.MAP_ID"
        const val EXTRA_ROUTE_ID = "com.rastrox.app.maps.ROUTE_ID"
    }
}
