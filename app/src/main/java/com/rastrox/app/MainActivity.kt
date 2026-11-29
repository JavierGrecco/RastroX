package com.rastrox.app

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.database.Cursor
import android.net.Uri
import android.os.Bundle
import android.provider.OpenableColumns
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import com.rastrox.app.library.LocalRouteLibrary
import com.rastrox.app.library.SavedRoute
import com.rastrox.app.maps.LocalMapLibrary
import com.rastrox.app.maps.OfflineMap
import com.rastrox.app.maps.OfflineMapActivity
import java.util.Locale
import java.util.concurrent.Executors

class MainActivity : Activity() {
    private val ioExecutor = Executors.newSingleThreadExecutor()
    private lateinit var routeLibrary: LocalRouteLibrary
    private lateinit var mapLibrary: LocalMapLibrary
    private lateinit var statusText: TextView
    private lateinit var routesContainer: LinearLayout
    private lateinit var mapsContainer: LinearLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        routeLibrary = LocalRouteLibrary(this)
        mapLibrary = LocalMapLibrary(this)
        buildScreen()
        refreshLibrary()
        handleIncomingIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleIncomingIntent(intent)
    }

    private fun buildScreen() {
        val scrollView = ScrollView(this)
        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(28), dp(20), dp(24))
            setBackgroundColor(0xFFF5F6F1.toInt())
        }

        content.addView(TextView(this).apply {
            text = "RastroX"
            textSize = 30f
            setTextColor(0xFF183D32.toInt())
        })
        content.addView(TextView(this).apply {
            text = "Recorridos y mapas guardados en este dispositivo"
            textSize = 15f
            setTextColor(0xFF4F6259.toInt())
            setPadding(0, dp(4), 0, dp(18))
        })

        content.addView(Button(this).apply {
            text = "Importar recorrido GPX"
            setOnClickListener { openGpxPicker() }
        })
        content.addView(Button(this).apply {
            text = "Agregar mapa offline (.map)"
            setOnClickListener { openMapPicker() }
        })

        statusText = TextView(this).apply {
            textSize = 14f
            setTextColor(0xFF35473F.toInt())
            setPadding(0, dp(12), 0, dp(18))
        }
        content.addView(statusText)

        content.addView(sectionTitle("Mapas offline"))
        mapsContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }
        content.addView(mapsContainer)

        content.addView(sectionTitle("Mis recorridos"))
        routesContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }
        content.addView(routesContainer)

        content.addView(TextView(this).apply {
            text = "Los archivos importados se guardan en el almacenamiento privado de RastroX. Exportá una copia de seguridad antes de desinstalar la aplicación o cambiar de teléfono."
            textSize = 12f
            setTextColor(0xFF66736C.toInt())
            setPadding(0, dp(24), 0, 0)
        })

        scrollView.addView(content)
        setContentView(scrollView)
    }

    private fun sectionTitle(value: String) = TextView(this).apply {
        text = value
        textSize = 20f
        setTextColor(0xFF183D32.toInt())
        setPadding(0, dp(16), 0, dp(10))
    }

    private fun openGpxPicker() {
        val picker = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            putExtra(
                Intent.EXTRA_MIME_TYPES,
                arrayOf("application/gpx+xml", "application/xml", "text/xml", "application/octet-stream")
            )
        }
        @Suppress("DEPRECATION")
        startActivityForResult(picker, REQUEST_OPEN_GPX)
    }

    private fun openMapPicker() {
        val picker = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            putExtra(
                Intent.EXTRA_MIME_TYPES,
                arrayOf("application/octet-stream", "application/x-mapsforge-map")
            )
        }
        @Suppress("DEPRECATION")
        startActivityForResult(picker, REQUEST_OPEN_MAP)
    }

    @Deprecated("Se conserva compatibilidad con Android 8+")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (resultCode != RESULT_OK) return
        val uri = data?.data ?: return
        when (requestCode) {
            REQUEST_OPEN_GPX -> importRoute(uri)
            REQUEST_OPEN_MAP -> importMap(uri)
        }
    }

    private fun handleIncomingIntent(incoming: Intent?) {
        if (incoming == null) return
        val uri = when (incoming.action) {
            Intent.ACTION_VIEW -> incoming.data
            Intent.ACTION_SEND -> {
                @Suppress("DEPRECATION")
                incoming.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
            }
            else -> null
        } ?: return

        val displayName = queryDisplayName(uri)
        if (displayName?.endsWith(".gpx", ignoreCase = true) == true ||
            incoming.type?.contains("gpx", ignoreCase = true) == true
        ) {
            importRoute(uri)
        } else if (displayName?.endsWith(".map", ignoreCase = true) == true) {
            importMap(uri)
        }
    }

    private fun importRoute(uri: Uri) {
        statusText.text = "Importando y validando el GPX..."
        ioExecutor.execute {
            try {
                val displayName = queryDisplayName(uri)
                val savedRoute = routeLibrary.importGpx(uri, displayName)
                val routes = routeLibrary.listRoutes()
                val maps = mapLibrary.listMaps()
                runOnUiThread {
                    statusText.text = "Recorrido importado: " + savedRoute.name
                    renderLibrary(routes, maps)
                    Toast.makeText(this, "GPX guardado en este dispositivo", Toast.LENGTH_SHORT).show()
                }
            } catch (exception: Exception) {
                runOnUiThread {
                    statusText.text = "No se pudo importar el GPX: " +
                        (exception.message ?: "formato no válido")
                }
            }
        }
    }

    private fun importMap(uri: Uri) {
        statusText.text = "Importando y validando el mapa offline..."
        ioExecutor.execute {
            try {
                val savedMap = mapLibrary.importMap(uri)
                val maps = mapLibrary.listMaps()
                val routes = routeLibrary.listRoutes()
                runOnUiThread {
                    statusText.text = "Mapa agregado: " + savedMap.name
                    renderLibrary(routes, maps)
                    Toast.makeText(this, "Mapa guardado para uso sin conexión", Toast.LENGTH_LONG).show()
                }
            } catch (exception: Exception) {
                runOnUiThread {
                    statusText.text = "No se pudo importar el mapa: " +
                        (exception.message ?: "archivo no válido")
                }
            }
        }
    }

    private fun queryDisplayName(uri: Uri): String? {
        var cursor: Cursor? = null
        return try {
            cursor = contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
            if (cursor != null && cursor.moveToFirst()) {
                cursor.getString(cursor.getColumnIndexOrThrow(OpenableColumns.DISPLAY_NAME))
            } else null
        } catch (_: Exception) {
            null
        } finally {
            cursor?.close()
        }
    }

    private fun refreshLibrary() {
        ioExecutor.execute {
            val routes = routeLibrary.listRoutes()
            val maps = mapLibrary.listMaps()
            runOnUiThread { renderLibrary(routes, maps) }
        }
    }

    private fun renderLibrary(routes: List<SavedRoute>, maps: List<OfflineMap>) {
        mapsContainer.removeAllViews()
        routesContainer.removeAllViews()

        if (maps.isEmpty()) {
            mapsContainer.addView(TextView(this).apply {
                text = "No hay mapas importados. Seleccioná un archivo Mapsforge (.map) para utilizar mapas locales sin internet."
                textSize = 14f
                setTextColor(0xFF66736C.toInt())
                setPadding(0, dp(4), 0, dp(12))
            })
        } else {
            maps.forEach { map ->
                val card = createCard()
                card.addView(TextView(this).apply {
                    text = map.name
                    textSize = 16f
                    setTextColor(0xFF183D32.toInt())
                })
                card.addView(TextView(this).apply {
                    text = formatBytes(map.sizeBytes)
                    textSize = 12f
                    setTextColor(0xFF66736C.toInt())
                    setPadding(0, dp(4), 0, dp(6))
                })
                card.addView(Button(this).apply {
                    text = "Abrir mapa"
                    setOnClickListener { openMap(map, null) }
                })
                val params = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { bottomMargin = dp(10) }
                mapsContainer.addView(card, params)
            }
        }

        if (routes.isEmpty()) {
            routesContainer.addView(TextView(this).apply {
                text = "Todavía no hay recorridos. Importá un GPX descargado desde Wikiloc u otra aplicación compatible."
                textSize = 14f
                setTextColor(0xFF66736C.toInt())
                setPadding(0, dp(4), 0, dp(12))
            })
        } else {
            routes.forEach { route ->
                val card = createCard()
                card.addView(TextView(this).apply {
                    text = route.name
                    textSize = 17f
                    setTextColor(0xFF183D32.toInt())
                })
                val summary = String.format(
                    Locale.getDefault(),
                    "%d puntos · %d segmentos · %d waypoints · %.2f km",
                    route.pointCount,
                    route.segmentCount,
                    route.waypointCount,
                    route.distanceMeters / 1000.0
                )
                card.addView(TextView(this).apply {
                    text = summary
                    textSize = 13f
                    setTextColor(0xFF66736C.toInt())
                    setPadding(0, dp(5), 0, dp(2))
                })
                card.addView(Button(this).apply {
                    text = "Ver recorrido en mapa"
                    isEnabled = maps.isNotEmpty()
                    setOnClickListener { chooseMapForRoute(route, maps) }
                })
                val params = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { bottomMargin = dp(10) }
                routesContainer.addView(card, params)
            }
        }
    }

    private fun chooseMapForRoute(route: SavedRoute, maps: List<OfflineMap>) {
        if (maps.isEmpty()) {
            statusText.text = "Primero agregá un mapa offline (.map)"
            return
        }
        if (maps.size == 1) {
            openMap(maps.first(), route.id)
            return
        }
        AlertDialog.Builder(this)
            .setTitle("Elegir mapa")
            .setItems(maps.map { it.name }.toTypedArray()) { _, which ->
                openMap(maps[which], route.id)
            }
            .setNegativeButton("Cancelar", null)
            .show()
    }

    private fun openMap(map: OfflineMap, routeId: String?) {
        val mapIntent = Intent(this, OfflineMapActivity::class.java)
            .putExtra(OfflineMapActivity.EXTRA_MAP_ID, map.id)
        if (routeId != null) {
            mapIntent.putExtra(OfflineMapActivity.EXTRA_ROUTE_ID, routeId)
        }
        startActivity(mapIntent)
    }

    private fun createCard() = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setPadding(dp(14), dp(12), dp(14), dp(12))
        setBackgroundColor(0xFFFFFFFF.toInt())
    }

    private fun formatBytes(value: Long): String {
        val mb = value.toDouble() / (1024.0 * 1024.0)
        return String.format(Locale.getDefault(), "%.0f MB", mb)
    }

    private fun dp(value: Int): Int =
        (value * resources.displayMetrics.density).toInt()

    override fun onDestroy() {
        ioExecutor.shutdown()
        super.onDestroy()
    }

    private companion object {
        const val REQUEST_OPEN_GPX = 4102
        const val REQUEST_OPEN_MAP = 4103
    }
}
