package com.rastrox.app

import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.database.Cursor
import android.net.Uri
import android.os.Bundle
import android.provider.OpenableColumns
import android.text.InputType
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import com.rastrox.app.backup.LocalBackupManager
import com.rastrox.app.library.LocalRouteLibrary
import com.rastrox.app.library.SavedRoute
import com.rastrox.app.maps.LocalMapLibrary
import com.rastrox.app.maps.OfflineMap
import com.rastrox.app.maps.OfflineMapActivity
import com.rastrox.app.places.LocalPlaceStore
import com.rastrox.app.places.SavedPlace
import com.rastrox.app.places.SharedCoordinates
import com.rastrox.app.places.SharedLocationParser
import java.util.Locale
import java.util.concurrent.Executors

class MainActivity : Activity() {
    private val ioExecutor = Executors.newSingleThreadExecutor()
    private lateinit var routeLibrary: LocalRouteLibrary
    private lateinit var mapLibrary: LocalMapLibrary
    private lateinit var placeStore: LocalPlaceStore
    private lateinit var statusText: TextView
    private lateinit var routesContainer: LinearLayout
    private lateinit var mapsContainer: LinearLayout
    private lateinit var placesContainer: LinearLayout

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        routeLibrary = LocalRouteLibrary(this)
        mapLibrary = LocalMapLibrary(this)
        placeStore = LocalPlaceStore(this)
        buildScreen()
        refreshLibrary()
        handleIncomingIntent(intent)
    }

    override fun onResume() {
        super.onResume()
        if (::routeLibrary.isInitialized && ::mapLibrary.isInitialized && ::placeStore.isInitialized) {
            refreshLibrary()
        }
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
            text = "Recorridos, mapas y destinos guardados en este dispositivo"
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
        content.addView(Button(this).apply {
            text = "Guardar ubicación por coordenadas"
            setOnClickListener { showManualPlaceDialog() }
        })
        content.addView(Button(this).apply {
            text = "Exportar copia de seguridad"
            setOnClickListener { openBackupExport() }
        })
        content.addView(Button(this).apply {
            text = "Restaurar copia de seguridad"
            setOnClickListener { openBackupRestore() }
        })

        statusText = TextView(this).apply {
            textSize = 14f
            setTextColor(0xFF35473F.toInt())
            setPadding(0, dp(12), 0, dp(18))
        }
        content.addView(statusText)

        content.addView(sectionTitle("Destinos y ubicaciones"))
        placesContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }
        content.addView(placesContainer)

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
            text = "Los recorridos, mapas y destinos se guardan localmente. Exportá una copia externa antes de desinstalar la aplicación o cambiar de teléfono; la restauración integrada todavía está pendiente."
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
            REQUEST_BACKUP_EXPORT -> exportBackup(uri)
            REQUEST_BACKUP_RESTORE -> confirmRestoreBackup(uri)
        }
    }

    private fun openBackupExport() {
        val timestamp = java.text.SimpleDateFormat("yyyyMMdd-HHmm", Locale.ROOT)
            .format(java.util.Date())
        val createIntent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "application/zip"
            putExtra(Intent.EXTRA_TITLE, "RastroX-respaldo-" + timestamp + ".zip")
        }
        @Suppress("DEPRECATION")
        startActivityForResult(createIntent, REQUEST_BACKUP_EXPORT)
    }

    private fun openBackupRestore() {
        val openIntent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "application/zip"
        }
        @Suppress("DEPRECATION")
        startActivityForResult(openIntent, REQUEST_BACKUP_RESTORE)
    }

    private fun exportBackup(uri: Uri) {
        statusText.text = "Creando copia de seguridad..."
        ioExecutor.execute {
            try {
                val output = contentResolver.openOutputStream(uri)
                    ?: throw IllegalArgumentException("No se pudo crear el archivo de copia")
                LocalBackupManager(this, placeStore).exportTo(output)
                runOnUiThread {
                    statusText.text = "Copia creada. Guardá el archivo en un lugar seguro."
                    Toast.makeText(this, "Respaldo RastroX exportado", Toast.LENGTH_LONG).show()
                }
            } catch (exception: Exception) {
                runOnUiThread {
                    statusText.text = "No se pudo crear la copia: " +
                        (exception.message ?: "error de almacenamiento")
                }
            }
        }
    }

    private fun confirmRestoreBackup(uri: Uri) {
        AlertDialog.Builder(this)
            .setTitle("Restaurar biblioteca")
            .setMessage(
                "Se agregarán los recorridos y destinos de la copia a esta biblioteca. " +
                    "No se borrarán los datos actuales. Los mapas descargados no se incluyen."
            )
            .setNegativeButton("Cancelar", null)
            .setPositiveButton("Restaurar") { _, _ -> restoreBackup(uri) }
            .show()
    }

    private fun restoreBackup(uri: Uri) {
        statusText.text = "Validando y restaurando la copia..."
        ioExecutor.execute {
            try {
                val input = contentResolver.openInputStream(uri)
                    ?: throw IllegalArgumentException("No se pudo abrir el archivo de copia")
                val result = LocalBackupManager(this, placeStore).restoreFrom(input)
                val routes = routeLibrary.listRoutes()
                val maps = mapLibrary.listMaps()
                val places = placeStore.list()
                runOnUiThread {
                    renderLibrary(routes, maps, places)
                    statusText.text = String.format(
                        Locale.getDefault(),
                        "Restauración terminada: %d recorridos y %d destinos agregados.",
                        result.routesAdded,
                        result.placesAdded
                    )
                    val duplicateMessage =
                        "Omitidos duplicados: " + result.duplicateRoutesSkipped +
                        " recorridos y " + result.duplicatePlacesSkipped + " destinos."
                    Toast.makeText(this, duplicateMessage, Toast.LENGTH_LONG).show()
                }
            } catch (exception: Exception) {
                runOnUiThread {
                    statusText.text = "No se pudo restaurar la copia: " +
                        (exception.message ?: "archivo no válido")
                }
            }
        }
    }

    private fun handleIncomingIntent(incoming: Intent?) {
        if (incoming == null) return
        when (incoming.action) {
            Intent.ACTION_VIEW -> {
                val uri = incoming.data ?: return
                processIncomingUri(uri, incoming.type, null)
            }
            Intent.ACTION_SEND -> {
                @Suppress("DEPRECATION")
                val attachment = incoming.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
                if (attachment != null) {
                    processIncomingUri(
                        attachment,
                        incoming.type,
                        incoming.getStringExtra(Intent.EXTRA_TEXT)
                    )
                } else {
                    handleSharedLocation(incoming.getStringExtra(Intent.EXTRA_TEXT))
                }
            }
            else -> Unit
        }
    }

    private fun processIncomingUri(uri: Uri, mimeType: String?, sharedText: String?) {
        val displayName = queryDisplayName(uri)
        when {
            displayName?.endsWith(".gpx", ignoreCase = true) == true ||
                mimeType?.contains("gpx", ignoreCase = true) == true -> importRoute(uri)

            displayName?.endsWith(".map", ignoreCase = true) == true -> importMap(uri)

            else -> {
                val raw = sharedText?.takeIf { it.isNotBlank() } ?: uri.toString()
                handleSharedLocation(raw)
            }
        }
    }

    private fun handleSharedLocation(raw: String?) {
        val coordinates = SharedLocationParser.parse(raw)
        if (coordinates == null) {
            statusText.text =
                "El enlace compartido no contiene coordenadas reconocibles. Compartí un pin con coordenadas o ingresalas manualmente."
            return
        }
        showSaveSharedPlaceDialog(coordinates, raw.orEmpty())
    }

    private fun showManualPlaceDialog() {
        val form = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(8), dp(20), 0)
        }
        val name = inputField("Nombre del lugar")
        val latitude = inputField("Latitud (ej. -27.3621)", coordinateInputType())
        val longitude = inputField("Longitud (ej. -55.9002)", coordinateInputType())
        val notes = inputField("Notas (opcional)")
        form.addView(name)
        form.addView(latitude)
        form.addView(longitude)
        form.addView(notes)

        AlertDialog.Builder(this)
            .setTitle("Guardar ubicación")
            .setView(form)
            .setNegativeButton("Cancelar", null)
            .setPositiveButton("Guardar", null)
            .create()
            .also { dialog ->
                dialog.setOnShowListener {
                    dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                        val title = name.text.toString().trim()
                        val lat = latitude.text.toString().trim().toDoubleOrNull()
                        val lon = longitude.text.toString().trim().toDoubleOrNull()
                        if (title.isBlank() || lat == null || lon == null ||
                            !lat.isFinite() || !lon.isFinite() ||
                            lat !in -90.0..90.0 || lon !in -180.0..180.0
                        ) {
                            Toast.makeText(
                                this,
                                "Ingresá un nombre y coordenadas válidas.",
                                Toast.LENGTH_LONG
                            ).show()
                            return@setOnClickListener
                        }
                        placeStore.add(
                            title,
                            lat,
                            lon,
                            notes.text.toString(),
                            source = "Coordenadas ingresadas"
                        )
                        dialog.dismiss()
                        refreshLibrary()
                        statusText.text = "Ubicación guardada: " + title
                    }
                }
                dialog.show()
            }
    }

    private fun showSaveSharedPlaceDialog(coordinates: SharedCoordinates, original: String) {
        val form = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(8), dp(20), 0)
        }
        val name = inputField("Nombre del lugar").apply {
            setText("Ubicación compartida")
        }
        val notes = inputField("Notas (opcional)")
        form.addView(TextView(this).apply {
            text = String.format(
                Locale.getDefault(),
                "Latitud: %.6f\nLongitud: %.6f",
                coordinates.latitude,
                coordinates.longitude
            )
            textSize = 14f
            setTextColor(0xFF35473F.toInt())
            setPadding(0, 0, 0, dp(8))
        })
        form.addView(name)
        form.addView(notes)

        AlertDialog.Builder(this)
            .setTitle("Guardar lugar compartido")
            .setView(form)
            .setNegativeButton("Cancelar", null)
            .setPositiveButton("Guardar", null)
            .create()
            .also { dialog ->
                dialog.setOnShowListener {
                    dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                        val title = name.text.toString().trim()
                        if (title.isBlank()) {
                            Toast.makeText(this, "Ingresá un nombre para el lugar.", Toast.LENGTH_SHORT).show()
                            return@setOnClickListener
                        }
                        placeStore.add(
                            title,
                            coordinates.latitude,
                            coordinates.longitude,
                            notes.text.toString().ifBlank { original.take(250) },
                            source = "Ubicación compartida"
                        )
                        dialog.dismiss()
                        refreshLibrary()
                        statusText.text = "Ubicación guardada: " + title
                    }
                }
                dialog.show()
            }
    }

    private fun inputField(hintText: String, type: Int = InputType.TYPE_CLASS_TEXT) =
        EditText(this).apply {
            hint = hintText
            inputType = type
            textSize = 15f
            setSingleLine(false)
        }

    private fun coordinateInputType(): Int =
        InputType.TYPE_CLASS_NUMBER or
            InputType.TYPE_NUMBER_FLAG_DECIMAL or
            InputType.TYPE_NUMBER_FLAG_SIGNED

    private fun importRoute(uri: Uri) {
        statusText.text = "Importando y validando el GPX..."
        ioExecutor.execute {
            try {
                val displayName = queryDisplayName(uri)
                val savedRoute = routeLibrary.importGpx(uri, displayName)
                val routes = routeLibrary.listRoutes()
                val maps = mapLibrary.listMaps()
                val places = placeStore.list()
                runOnUiThread {
                    statusText.text = "Recorrido importado: " + savedRoute.name
                    renderLibrary(routes, maps, places)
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
                val places = placeStore.list()
                runOnUiThread {
                    statusText.text = "Mapa agregado: " + savedMap.name
                    renderLibrary(routes, maps, places)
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
            val places = placeStore.list()
            runOnUiThread { renderLibrary(routes, maps, places) }
        }
    }

    private fun renderLibrary(
        routes: List<SavedRoute>,
        maps: List<OfflineMap>,
        places: List<SavedPlace>
    ) {
        mapsContainer.removeAllViews()
        routesContainer.removeAllViews()
        placesContainer.removeAllViews()

        if (places.isEmpty()) {
            placesContainer.addView(emptyLabel("Todavía no hay destinos guardados. Podés ingresar coordenadas o compartir una ubicación desde otra aplicación."))
        } else {
            places.forEach { place ->
                val card = createCard()
                card.addView(TextView(this).apply {
                    text = place.name
                    textSize = 17f
                    setTextColor(0xFF183D32.toInt())
                })
                card.addView(TextView(this).apply {
                    text = String.format(
                        Locale.getDefault(),
                        "%.6f, %.6f",
                        place.latitude,
                        place.longitude
                    ) + (place.notes?.let { "\n" + it } ?: "")
                    textSize = 13f
                    setTextColor(0xFF66736C.toInt())
                    setPadding(0, dp(4), 0, dp(4))
                })
                val actions = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
                actions.addView(Button(this@MainActivity).apply {
                    text = "Ver en mapa"
                    isEnabled = maps.isNotEmpty()
                    setOnClickListener { chooseMapForPlace(place, maps) }
                })
                actions.addView(Button(this@MainActivity).apply {
                    text = "Eliminar"
                    setOnClickListener {
                        AlertDialog.Builder(this@MainActivity)
                            .setTitle("Eliminar ubicación")
                            .setMessage("¿Eliminar " + place.name + " de tu biblioteca?")
                            .setNegativeButton("Cancelar", null)
                            .setPositiveButton("Eliminar") { _, _ ->
                                placeStore.delete(place.id)
                                refreshLibrary()
                            }
                            .show()
                    }
                })
                card.addView(actions)
                placesContainer.addView(card, cardLayoutParams())
            }
        }

        if (maps.isEmpty()) {
            mapsContainer.addView(emptyLabel("No hay mapas importados. Seleccioná un archivo Mapsforge (.map) para usar mapas locales sin internet."))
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
                    setOnClickListener { openMap(map, null, null) }
                })
                mapsContainer.addView(card, cardLayoutParams())
            }
        }

        if (routes.isEmpty()) {
            routesContainer.addView(emptyLabel("Todavía no hay recorridos. Importá un GPX descargado desde Wikiloc u otra aplicación compatible."))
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
                routesContainer.addView(card, cardLayoutParams())
            }
        }
    }

    private fun chooseMapForRoute(route: SavedRoute, maps: List<OfflineMap>) {
        if (maps.isEmpty()) {
            statusText.text = "Primero agregá un mapa offline (.map)"
            return
        }
        if (maps.size == 1) {
            openMap(maps.first(), route.id, null)
            return
        }
        AlertDialog.Builder(this)
            .setTitle("Elegir mapa")
            .setItems(maps.map { it.name }.toTypedArray()) { _, which ->
                openMap(maps[which], route.id, null)
            }
            .setNegativeButton("Cancelar", null)
            .show()
    }

    private fun chooseMapForPlace(place: SavedPlace, maps: List<OfflineMap>) {
        if (maps.isEmpty()) {
            statusText.text = "Primero agregá un mapa offline (.map)"
            return
        }
        if (maps.size == 1) {
            openMap(maps.first(), null, place)
            return
        }
        AlertDialog.Builder(this)
            .setTitle("Elegir mapa")
            .setItems(maps.map { it.name }.toTypedArray()) { _, which ->
                openMap(maps[which], null, place)
            }
            .setNegativeButton("Cancelar", null)
            .show()
    }

    private fun openMap(map: OfflineMap, routeId: String?, place: SavedPlace?) {
        val mapIntent = Intent(this, OfflineMapActivity::class.java)
            .putExtra(OfflineMapActivity.EXTRA_MAP_ID, map.id)
        if (routeId != null) {
            mapIntent.putExtra(OfflineMapActivity.EXTRA_ROUTE_ID, routeId)
        }
        if (place != null) {
            mapIntent.putExtra(OfflineMapActivity.EXTRA_TARGET_LAT, place.latitude)
            mapIntent.putExtra(OfflineMapActivity.EXTRA_TARGET_LON, place.longitude)
            mapIntent.putExtra(OfflineMapActivity.EXTRA_TARGET_NAME, place.name)
        }
        startActivity(mapIntent)
    }

    private fun emptyLabel(value: String) = TextView(this).apply {
        text = value
        textSize = 14f
        setTextColor(0xFF66736C.toInt())
        setPadding(0, dp(4), 0, dp(12))
    }

    private fun createCard() = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setPadding(dp(14), dp(12), dp(14), dp(12))
        setBackgroundColor(0xFFFFFFFF.toInt())
    }

    private fun cardLayoutParams() = LinearLayout.LayoutParams(
        LinearLayout.LayoutParams.MATCH_PARENT,
        LinearLayout.LayoutParams.WRAP_CONTENT
    ).apply { bottomMargin = dp(10) }

    private fun formatBytes(value: Long): String {
        val mb = value.toDouble() / (1024.0 * 1024.0)
        return String.format(Locale.getDefault(), "%.0f MB", mb)
    }

    private fun dp(value: Int): Int =
        (value * resources.displayMetrics.density).toInt()

    override fun onDestroy() {
        ioExecutor.shutdown()
        placeStore.close()
        super.onDestroy()
    }

    private companion object {
        const val REQUEST_OPEN_GPX = 4102
        const val REQUEST_OPEN_MAP = 4103
        const val REQUEST_BACKUP_EXPORT = 4104
        const val REQUEST_BACKUP_RESTORE = 4105
    }
}
