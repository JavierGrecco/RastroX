package com.rastrox.app

import android.app.Activity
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
import java.util.Locale
import java.util.concurrent.Executors

class MainActivity : Activity() {
    private val ioExecutor = Executors.newSingleThreadExecutor()
    private lateinit var routeLibrary: LocalRouteLibrary
    private lateinit var statusText: TextView
    private lateinit var routesContainer: LinearLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        routeLibrary = LocalRouteLibrary(this)
        buildScreen()
        refreshRoutes()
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
            text = "Biblioteca local de recorridos GPS"
            textSize = 16f
            setTextColor(0xFF4F6259.toInt())
            setPadding(0, dp(4), 0, dp(18))
        })

        content.addView(Button(this).apply {
            text = "Importar archivo GPX"
            setOnClickListener { openGpxPicker() }
        })

        statusText = TextView(this).apply {
            textSize = 14f
            setTextColor(0xFF35473F.toInt())
            setPadding(0, dp(12), 0, dp(18))
        }
        content.addView(statusText)

        content.addView(TextView(this).apply {
            text = "Mis recorridos"
            textSize = 20f
            setTextColor(0xFF183D32.toInt())
            setPadding(0, dp(4), 0, dp(10))
        })

        routesContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }
        content.addView(routesContainer)

        content.addView(TextView(this).apply {
            text = "Los archivos GPX importados se guardan en el almacenamiento privado de este teléfono. No se envían a ningún servidor."
            textSize = 12f
            setTextColor(0xFF66736C.toInt())
            setPadding(0, dp(24), 0, 0)
        })

        scrollView.addView(content)
        setContentView(scrollView)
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

    @Deprecated("Usa el selector de documentos heredado para mantener compatibilidad con Android 8+")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == REQUEST_OPEN_GPX && resultCode == RESULT_OK) {
            data?.data?.let { importRoute(it) }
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
        }
        if (uri != null) importRoute(uri)
    }

    private fun importRoute(uri: Uri) {
        statusText.text = "Importando y validando el archivo..."
        ioExecutor.execute {
            try {
                val displayName = queryDisplayName(uri)
                val savedRoute = routeLibrary.importGpx(uri, displayName)
                val routes = routeLibrary.listRoutes()
                runOnUiThread {
                    statusText.text = "Recorrido importado: " + savedRoute.name
                    renderRoutes(routes)
                    Toast.makeText(this, "GPX guardado en este dispositivo", Toast.LENGTH_SHORT).show()
                }
            } catch (exception: Exception) {
                runOnUiThread {
                    statusText.text = "No se pudo importar el archivo: " +
                        (exception.message ?: "formato no válido")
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
            } else {
                null
            }
        } catch (_: Exception) {
            null
        } finally {
            cursor?.close()
        }
    }

    private fun refreshRoutes() {
        ioExecutor.execute {
            val routes = routeLibrary.listRoutes()
            runOnUiThread { renderRoutes(routes) }
        }
    }

    private fun renderRoutes(routes: List<SavedRoute>) {
        routesContainer.removeAllViews()
        if (routes.isEmpty()) {
            routesContainer.addView(TextView(this).apply {
                text = "Todavía no hay recorridos. Importá un archivo GPX para comenzar."
                textSize = 14f
                setTextColor(0xFF66736C.toInt())
                setPadding(0, dp(8), 0, dp(12))
            })
            return
        }

        routes.forEach { route ->
            val card = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(dp(14), dp(12), dp(14), dp(12))
                setBackgroundColor(0xFFFFFFFF.toInt())
            }
            card.addView(TextView(this).apply {
                text = route.name
                textSize = 17f
                setTextColor(0xFF183D32.toInt())
            })
            val distanceKm = route.distanceMeters / 1000.0
            val summary = String.format(
                Locale.getDefault(),
                "%d puntos · %d segmentos · %d waypoints · %.2f km",
                route.pointCount,
                route.segmentCount,
                route.waypointCount,
                distanceKm
            )
            card.addView(TextView(this).apply {
                text = summary
                textSize = 13f
                setTextColor(0xFF66736C.toInt())
                setPadding(0, dp(5), 0, 0)
            })
            val params = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(10) }
            routesContainer.addView(card, params)
        }
    }

    private fun dp(value: Int): Int =
        (value * resources.displayMetrics.density).toInt()

    override fun onDestroy() {
        ioExecutor.shutdown()
        super.onDestroy()
    }

    private companion object {
        const val REQUEST_OPEN_GPX = 4102
    }
}
