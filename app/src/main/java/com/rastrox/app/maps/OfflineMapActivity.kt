package com.rastrox.app.maps

import android.Manifest
import android.content.BroadcastReceiver
import android.content.IntentFilter
import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.net.Uri
import android.os.Bundle
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import com.rastrox.app.importer.GpxDocument
import com.rastrox.app.library.LocalRouteLibrary
import com.rastrox.app.navigation.GeoPoint
import com.rastrox.app.navigation.TrackGuidanceEngine
import com.rastrox.app.places.LocalPlaceStore
import com.rastrox.app.recording.RecordingContract
import com.rastrox.app.recording.TrackRecordingService
import androidx.core.content.ContextCompat
import org.mapsforge.core.graphics.Style
import org.mapsforge.core.model.LatLong
import org.mapsforge.map.android.graphics.AndroidGraphicFactory
import org.mapsforge.map.android.util.AndroidUtil
import org.mapsforge.map.android.view.MapView
import org.mapsforge.map.layer.cache.TileCache
import org.mapsforge.map.layer.overlay.Circle
import org.mapsforge.map.layer.overlay.Polyline
import org.mapsforge.map.layer.renderer.TileRendererLayer
import org.mapsforge.map.reader.MapFile
import org.mapsforge.map.rendertheme.internal.MapsforgeThemes
import java.io.File
import java.util.Locale

/**
 * Offline map viewer. When the user grants foreground location permission,
 * it requests GPS_PROVIDER only; it does not fall back to network location.
 */
class OfflineMapActivity : Activity() {
    private var mapView: MapView? = null
    private var mapFile: MapFile? = null
    private var tileRendererLayer: TileRendererLayer? = null
    private var tileCache: TileCache? = null
    private var locationManager: LocationManager? = null
    private lateinit var placeStore: LocalPlaceStore
    private var latestGpsLocation: Location? = null
    private var accuracyCircle: Circle? = null
    private var locationDot: Circle? = null
    private var followGps = true
    private var firstGpsFixHandled = false
    private var activeRouteSegments: List<List<GeoPoint>> = emptyList()
    private var consecutiveOffRouteFixes = 0
    private var consecutiveOnRouteFixes = 0
    private var offRouteState = false

    private lateinit var locationStatus: TextView
    private lateinit var routeGuidanceStatus: TextView
    private lateinit var locationButton: Button
    private lateinit var followButton: Button
    private lateinit var saveLocationButton: Button
    private lateinit var recordingButton: Button
    private lateinit var pauseRecordingButton: Button
    private lateinit var stopRecordingButton: Button

    private val recordingStateReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: android.content.Context?, intent: Intent?) {
            if (intent?.action == RecordingContract.ACTION_STATE_CHANGED) {
                refreshRecordingControls()
            }
        }
    }

    private val locationListener = object : LocationListener {
        override fun onLocationChanged(location: Location) {
            updateLocationOverlay(location)
        }

        override fun onProviderEnabled(provider: String) {
            if (provider == LocationManager.GPS_PROVIDER) {
                locationStatus.text = "GPS activado. Buscando satélites..."
                startGpsUpdates()
            }
        }

        override fun onProviderDisabled(provider: String) {
            if (provider == LocationManager.GPS_PROVIDER) {
                locationStatus.text = "El GPS está desactivado en el teléfono."
            }
        }

        @Deprecated("Deprecated by Android; provider status is not required for navigation")
        override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) = Unit
    }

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

        locationManager = getSystemService(LOCATION_SERVICE) as LocationManager
        placeStore = LocalPlaceStore(this)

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

        val controls = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(10), dp(8), dp(10), dp(8))
            setBackgroundColor(0xEAF5F6F1.toInt())
        }
        locationStatus = TextView(this).apply {
            text = "La ubicación GPS está detenida."
            textSize = 13f
            setTextColor(0xFF26362F.toInt())
        }
        locationButton = Button(this).apply {
            text = "Activar GPS"
            setOnClickListener { enableGpsFromUserAction() }
        }
        followButton = Button(this).apply {
            text = "Seguir posición: activado"
            setOnClickListener {
                followGps = !followGps
                updateFollowButton()
                if (followGps) {
                    accuracyCircle?.position?.let { mapView?.setCenter(it) }
                }
            }
        }
        saveLocationButton = Button(this).apply {
            text = "Guardar mi ubicación"
            isEnabled = false
            setOnClickListener { showSaveCurrentLocationDialog() }
        }
        routeGuidanceStatus = TextView(this).apply {
            text = "No se seleccionó un recorrido."
            textSize = 13f
            setTextColor(0xFF26362F.toInt())
            setPadding(0, dp(4), 0, dp(4))
        }
        controls.addView(locationStatus)
        controls.addView(routeGuidanceStatus)
        controls.addView(locationButton)
        controls.addView(followButton)
        controls.addView(saveLocationButton)
        recordingButton = Button(this).apply {
            text = "Iniciar grabación GPS"
            setOnClickListener { requestStartRecording() }
        }
        pauseRecordingButton = Button(this).apply {
            text = "Pausar grabación"
            visibility = android.view.View.GONE
            setOnClickListener { toggleRecordingPause() }
        }
        stopRecordingButton = Button(this).apply {
            text = "Finalizar y guardar GPX"
            visibility = android.view.View.GONE
            setOnClickListener { confirmStopRecording() }
        }
        controls.addView(recordingButton)
        controls.addView(pauseRecordingButton)
        controls.addView(stopRecordingButton)

        val controlsParams = FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT,
            ViewGroup.LayoutParams.WRAP_CONTENT,
            Gravity.TOP or Gravity.START
        ).apply {
            topMargin = dp(12)
            leftMargin = dp(12)
            rightMargin = dp(12)
        }
        root.addView(controls, controlsParams)

        val attribution = TextView(this).apply {
            text = "© OpenStreetMap contributors"
            textSize = 12f
            setTextColor(0xFF26362F.toInt())
            setBackgroundColor(0xDDF5F6F1.toInt())
            setPadding(dp(10), dp(6), dp(10), dp(6))
            setOnClickListener {
                runCatching {
                    startActivity(
                        Intent(
                            Intent.ACTION_VIEW,
                            Uri.parse("https://www.openstreetmap.org/copyright")
                        )
                    )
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
        renderer.setXmlRenderTheme(MapsforgeThemes.BIKER)
        tileRendererLayer = renderer
        view.layerManager.layers.add(renderer)

        val route = routeId?.let { LocalRouteLibrary(this).loadDocument(it) }
        activeRouteSegments = route?.guidanceSegments().orEmpty()
        consecutiveOffRouteFixes = 0
        consecutiveOnRouteFixes = 0
        offRouteState = false
        routeGuidanceStatus.text = if (activeRouteSegments.isEmpty()) {
            "No se seleccionó un recorrido."
        } else {
            "Siguiendo el trazado GPX seleccionado."
        }
        addTrackOverlays(view, route)

        val targetLatitude = intent.getDoubleExtra(EXTRA_TARGET_LAT, Double.NaN)
        val targetLongitude = intent.getDoubleExtra(EXTRA_TARGET_LON, Double.NaN)
        val targetPosition = if (
            targetLatitude.isFinite() && targetLongitude.isFinite() &&
            targetLatitude in -90.0..90.0 && targetLongitude in -180.0..180.0
        ) {
            LatLong(targetLatitude, targetLongitude)
        } else null

        val firstRoutePoint = route?.firstCoordinate()
        val center = targetPosition
            ?: firstRoutePoint?.let { LatLong(it.latitude, it.longitude) }
            ?: store.startPosition()
            ?: store.boundingBox().centerPoint
        val preferredZoom = store.startZoomLevel() ?: 12.toByte()

        if (targetPosition != null) {
            addWaypoint(view, targetPosition)
        }
        view.setCenter(center)
        view.setZoomLevel(if (targetPosition != null) 15.toByte() else if (route != null) 14.toByte() else preferredZoom)
        view.layerManager.redrawLayers()
    }

    override fun onStart() {
        super.onStart()
        ContextCompat.registerReceiver(
            this,
            recordingStateReceiver,
            IntentFilter(RecordingContract.ACTION_STATE_CHANGED),
            ContextCompat.RECEIVER_NOT_EXPORTED
        )
        refreshRecordingControls()
    }

    override fun onResume() {
        super.onResume()
        refreshRecordingControls()
        if (hasLocationPermission()) {
            startGpsUpdates()
        }
    }

    override fun onStop() {
        runCatching { unregisterReceiver(recordingStateReceiver) }
        super.onStop()
    }

    override fun onPause() {
        stopGpsUpdates()
        super.onPause()
    }

    private fun enableGpsFromUserAction() {
        if (!hasLocationPermission()) {
            requestPermissions(
                arrayOf(
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION
                ),
                REQUEST_LOCATION_PERMISSION
            )
            return
        }

        val manager = locationManager ?: return
        val enabled = runCatching {
            manager.isProviderEnabled(LocationManager.GPS_PROVIDER)
        }.getOrDefault(false)

        if (!enabled) {
            locationStatus.text = "Activá el proveedor GPS en los ajustes del teléfono."
            runCatching {
                startActivity(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS))
            }
            return
        }

        startGpsUpdates()
    }

    private fun hasLocationPermission(): Boolean =
        checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

    private fun startGpsUpdates() {
        if (!hasLocationPermission()) {
            locationStatus.text = "Permití el acceso a la ubicación para mostrar tu posición."
            locationButton.text = "Permitir ubicación"
            return
        }

        val manager = locationManager ?: return
        val gpsEnabled = runCatching {
            manager.isProviderEnabled(LocationManager.GPS_PROVIDER)
        }.getOrDefault(false)

        if (!gpsEnabled) {
            locationStatus.text = "El GPS está desactivado. Activá la ubicación del teléfono."
            locationButton.text = "Abrir ajustes GPS"
            return
        }

        try {
            @Suppress("MissingPermission")
            val lastKnown = manager.getLastKnownLocation(LocationManager.GPS_PROVIDER)
            if (lastKnown != null) updateLocationOverlay(lastKnown)

            @Suppress("MissingPermission")
            manager.requestLocationUpdates(
                LocationManager.GPS_PROVIDER,
                GPS_UPDATE_INTERVAL_MS,
                GPS_MIN_DISTANCE_METERS,
                locationListener,
                Looper.getMainLooper()
            )
            locationButton.text = "GPS activo"
            locationStatus.text = "Esperando posición GPS..."
        } catch (exception: SecurityException) {
            locationStatus.text = "Android no concedió permiso para utilizar el GPS."
            locationButton.text = "Permitir ubicación"
        } catch (exception: IllegalArgumentException) {
            locationStatus.text = "Este teléfono no informa un proveedor GPS."
            locationButton.text = "GPS no disponible"
        }
    }

    private fun stopGpsUpdates() {
        runCatching { locationManager?.removeUpdates(locationListener) }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQUEST_LOCATION_PERMISSION) {
            if (grantResults.any { it == PackageManager.PERMISSION_GRANTED }) {
                startGpsUpdates()
            } else {
                locationStatus.text = "Sin permiso de ubicación: el mapa seguirá funcionando sin el punto GPS."
                locationButton.text = "Permitir ubicación"
            }
        } else if (requestCode == REQUEST_RECORDING_PERMISSION) {
            if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                showStartRecordingDialog()
            } else {
                locationStatus.text = "La grabación necesita permiso de ubicación precisa."
            }
        }
    }

    private fun updateLocationOverlay(location: Location) {
        latestGpsLocation = Location(location)
        saveLocationButton.isEnabled = true
        val position = LatLong(location.latitude, location.longitude)
        val graphics = AndroidGraphicFactory.INSTANCE
        val view = mapView ?: return

        if (accuracyCircle == null) {
            val accuracyFill = graphics.createPaint().apply {
                setColor(0x332196F3)
                setStyle(Style.FILL)
            }
            val accuracyStroke = graphics.createPaint().apply {
                setColor(0x992196F3.toInt())
                setStrokeWidth(2f)
                setStyle(Style.STROKE)
            }
            accuracyCircle = Circle(
                position,
                location.accuracy.coerceAtLeast(5f),
                accuracyFill,
                accuracyStroke
            )
            view.layerManager.layers.add(accuracyCircle)
        } else {
            accuracyCircle?.setLatLong(position)
            accuracyCircle?.setRadius(location.accuracy.coerceAtLeast(5f))
        }

        if (locationDot == null) {
            val dotFill = graphics.createPaint().apply {
                setColor(0xFF1478F8.toInt())
                setStyle(Style.FILL)
            }
            val dotStroke = graphics.createPaint().apply {
                setColor(0xFFFFFFFF.toInt())
                setStrokeWidth(2.5f)
                setStyle(Style.STROKE)
            }
            locationDot = Circle(position, 5f, dotFill, dotStroke)
            view.layerManager.layers.add(locationDot)
        } else {
            locationDot?.setLatLong(position)
        }

        if (followGps && !firstGpsFixHandled) {
            view.setCenter(position)
            view.setZoomLevel(16.toByte())
            firstGpsFixHandled = true
        } else if (followGps) {
            view.setCenter(position)
        }

        val accuracyLabel = if (location.hasAccuracy()) {
            String.format(Locale.getDefault(), "± %.0f m", location.accuracy)
        } else {
            "precisión no informada"
        }
        locationStatus.text = String.format(
            Locale.getDefault(),
            "GPS activo · %.5f, %.5f · %s",
            location.latitude,
            location.longitude,
            accuracyLabel
        )
        locationButton.text = "GPS activo"
        updateRouteGuidance(location)
        view.layerManager.redrawLayers()
    }

    private fun requestStartRecording() {
        if (checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            val requested = mutableListOf(
                Manifest.permission.ACCESS_FINE_LOCATION,
                Manifest.permission.ACCESS_COARSE_LOCATION
            )
            if (android.os.Build.VERSION.SDK_INT >= 33 &&
                checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            ) {
                requested += Manifest.permission.POST_NOTIFICATIONS
            }
            requestPermissions(requested.toTypedArray(), REQUEST_RECORDING_PERMISSION)
            return
        }

        if (android.os.Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) {
            requestPermissions(
                arrayOf(Manifest.permission.POST_NOTIFICATIONS),
                REQUEST_RECORDING_PERMISSION
            )
            return
        }
        showStartRecordingDialog()
    }

    private fun showStartRecordingDialog() {
        val nameField = EditText(this).apply {
            val timestamp = java.text.SimpleDateFormat("dd/MM HH:mm", Locale.getDefault())
                .format(java.util.Date())
            setText("Salida " + timestamp)
            hint = "Nombre de la salida"
        }
        AlertDialog.Builder(this)
            .setTitle("Iniciar grabación GPS")
            .setMessage("RastroX seguirá registrando la posición con la pantalla apagada y mostrará una notificación mientras la salida esté activa.")
            .setView(nameField)
            .setNegativeButton("Cancelar", null)
            .setPositiveButton("Iniciar") { _, _ ->
                val name = nameField.text.toString().trim()
                if (name.isBlank()) {
                    Toast.makeText(this, "Ingresá un nombre para la salida.", Toast.LENGTH_SHORT).show()
                    return@setPositiveButton
                }
                val gpsEnabled = runCatching {
                    locationManager?.isProviderEnabled(LocationManager.GPS_PROVIDER) == true
                }.getOrDefault(false)
                if (!gpsEnabled) {
                    Toast.makeText(this, "Activá el GPS antes de iniciar la grabación.", Toast.LENGTH_LONG).show()
                    runCatching {
                        startActivity(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS))
                    }
                    return@setPositiveButton
                }
                val command = Intent(this, TrackRecordingService::class.java)
                    .setAction(RecordingContract.ACTION_START)
                    .putExtra(RecordingContract.EXTRA_ROUTE_NAME, name)
                try {
                    ContextCompat.startForegroundService(this, command)
                    recordingStatusText("Iniciando grabación: " + name)
                } catch (exception: Exception) {
                    Toast.makeText(
                        this,
                        "No se pudo iniciar la grabación: " + (exception.message ?: "error"),
                        Toast.LENGTH_LONG
                    ).show()
                }
            }
            .show()
    }

    private fun toggleRecordingPause() {
        val prefs = getSharedPreferences(RecordingContract.PREFS_NAME, MODE_PRIVATE)
        val paused = prefs.getBoolean(RecordingContract.KEY_PAUSED, false)
        sendRecordingCommand(
            if (paused) RecordingContract.ACTION_RESUME else RecordingContract.ACTION_PAUSE
        )
    }

    private fun confirmStopRecording() {
        AlertDialog.Builder(this)
            .setTitle("Finalizar grabación")
            .setMessage("Se cerrará el archivo GPX y se guardará en Mis recorridos.")
            .setNegativeButton("Seguir grabando", null)
            .setPositiveButton("Finalizar") { _, _ ->
                sendRecordingCommand(RecordingContract.ACTION_STOP)
            }
            .show()
    }

    private fun sendRecordingCommand(action: String) {
        val command = Intent(this, TrackRecordingService::class.java).setAction(action)
        try {
            ContextCompat.startForegroundService(this, command)
        } catch (exception: Exception) {
            Toast.makeText(
                this,
                "No se pudo enviar la orden: " + (exception.message ?: "error"),
                Toast.LENGTH_LONG
            ).show()
        }
    }

    private fun refreshRecordingControls() {
        if (!::recordingButton.isInitialized) return
        val prefs = getSharedPreferences(RecordingContract.PREFS_NAME, MODE_PRIVATE)
        val active = prefs.getBoolean(RecordingContract.KEY_ACTIVE, false)
        val paused = prefs.getBoolean(RecordingContract.KEY_PAUSED, false)
        recordingButton.visibility = if (active) android.view.View.GONE else android.view.View.VISIBLE
        pauseRecordingButton.visibility = if (active) android.view.View.VISIBLE else android.view.View.GONE
        stopRecordingButton.visibility = if (active) android.view.View.VISIBLE else android.view.View.GONE
        pauseRecordingButton.text = if (paused) "Reanudar grabación" else "Pausar grabación"
        routeGuidanceStatus.text = if (active) {
            val name = prefs.getString(RecordingContract.KEY_ROUTE_NAME, "Salida GPS")
            if (paused) "Grabación pausada: " + name else "Grabación activa: " + name
        } else if (activeRouteSegments.isEmpty()) {
            "No se seleccionó un recorrido."
        } else {
            "Siguiendo el trazado GPX seleccionado."
        }
    }

    private fun recordingStatusText(value: String) {
        locationStatus.text = value
        refreshRecordingControls()
    }

    private fun showSaveCurrentLocationDialog() {
        val location = latestGpsLocation ?: run {
            Toast.makeText(this, "Todavía no hay una posición GPS disponible.", Toast.LENGTH_SHORT).show()
            return
        }

        val form = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(8), dp(20), 0)
        }
        val nameField = EditText(this).apply {
            val timestamp = java.text.SimpleDateFormat("dd/MM HH:mm", Locale.getDefault())
                .format(java.util.Date())
            setText("Ubicación " + timestamp)
            hint = "Nombre del lugar"
            textSize = 16f
        }
        val coordinates = TextView(this).apply {
            text = String.format(
                Locale.getDefault(),
                "Latitud: %.6f\nLongitud: %.6f\nPrecisión estimada: ± %.0f m",
                location.latitude,
                location.longitude,
                if (location.hasAccuracy()) location.accuracy else 0f
            )
            textSize = 14f
            setTextColor(0xFF35473F.toInt())
            setPadding(0, 0, 0, dp(8))
        }
        form.addView(coordinates)
        form.addView(nameField)

        val dialog = AlertDialog.Builder(this)
            .setTitle("Guardar ubicación actual")
            .setView(form)
            .setNegativeButton("Cancelar", null)
            .setPositiveButton("Guardar", null)
            .create()

        dialog.setOnShowListener {
            dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
                val name = nameField.text.toString().trim()
                if (name.isBlank()) {
                    Toast.makeText(this, "Ingresá un nombre para esta ubicación.", Toast.LENGTH_SHORT).show()
                    return@setOnClickListener
                }

                val notes = if (location.hasAccuracy()) {
                    String.format(Locale.getDefault(), "Precisión GPS al guardar: ± %.0f m", location.accuracy)
                } else {
                    "Precisión GPS no informada"
                }
                placeStore.add(
                    name = name,
                    latitude = location.latitude,
                    longitude = location.longitude,
                    notes = notes,
                    category = "Ubicación GPS",
                    source = "GPS del dispositivo"
                )
                dialog.dismiss()
                Toast.makeText(this, "Ubicación guardada en tu biblioteca.", Toast.LENGTH_LONG).show()
                saveLocationButton.text = "Ubicación guardada"
                saveLocationButton.postDelayed({
                    if (!isFinishing) saveLocationButton.text = "Guardar mi ubicación"
                }, 1800L)
            }
        }
        dialog.show()
    }

    private fun updateRouteGuidance(location: Location) {
        if (activeRouteSegments.isEmpty()) return

        if (location.hasAccuracy() && location.accuracy > MAX_GUIDANCE_ACCURACY_METERS) {
            routeGuidanceStatus.text = String.format(
                Locale.getDefault(),
                "Precisión GPS baja (± %.0f m); esperando una posición mejor.",
                location.accuracy
            )
            return
        }

        val currentPoint = runCatching {
            GeoPoint(location.latitude, location.longitude)
        }.getOrNull() ?: return

        val bestMatch = activeRouteSegments
            .mapNotNull { segment -> TrackGuidanceEngine.evaluate(currentPoint, segment) }
            .minByOrNull { guidance -> guidance.distanceFromTrackMeters }

        if (bestMatch == null) {
            routeGuidanceStatus.text = "El GPX no contiene segmentos suficientes para seguimiento."
            return
        }

        val distanceFromTrack = bestMatch.distanceFromTrackMeters
        when {
            distanceFromTrack > OFF_ROUTE_ENTER_METERS -> {
                consecutiveOffRouteFixes += 1
                consecutiveOnRouteFixes = 0
                if (consecutiveOffRouteFixes >= OFF_ROUTE_CONFIRMATION_FIXES) {
                    offRouteState = true
                }
            }
            distanceFromTrack < ON_ROUTE_REENTRY_METERS -> {
                consecutiveOnRouteFixes += 1
                consecutiveOffRouteFixes = 0
                if (consecutiveOnRouteFixes >= ON_ROUTE_CONFIRMATION_FIXES) {
                    offRouteState = false
                }
            }
            else -> {
                consecutiveOffRouteFixes = 0
                consecutiveOnRouteFixes = 0
            }
        }

        val bearingText = bestMatch.bearingToNextPointDegrees?.let { bearing ->
            String.format(Locale.getDefault(), " · rumbo %.0f°", bearing)
        }.orEmpty()
        routeGuidanceStatus.text = if (offRouteState) {
            String.format(
                Locale.getDefault(),
                "Posible desvío · %.0f m del trazado%s",
                distanceFromTrack,
                bearingText
            )
        } else {
            String.format(
                Locale.getDefault(),
                "Trazado próximo · %.0f m de distancia · %.0f m restantes en este tramo%s",
                distanceFromTrack,
                bestMatch.distanceRemainingMeters,
                bearingText
            )
        }
        routeGuidanceStatus.setTextColor(
            if (offRouteState) 0xFFB45309.toInt() else 0xFF26362F.toInt()
        )
    }

    private fun GpxDocument.guidanceSegments(): List<List<GeoPoint>> {
        val trackSegments = tracks.flatMap { track ->
            track.segments.map { segment ->
                segment.points.map { point -> point.coordinate }
            }
        }.filter { it.size >= 2 }

        if (trackSegments.isNotEmpty()) return trackSegments

        return routes.map { route ->
            route.points.map { point -> point.coordinate }
        }.filter { it.size >= 2 }
    }

    private fun updateFollowButton() {
        followButton.text = if (followGps) {
            "Seguir posición: activado"
        } else {
            "Seguir posición: desactivado"
        }
    }

    private fun addTrackOverlays(view: MapView, document: GpxDocument?) {
        if (document == null) return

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
        document.waypoints.forEach { waypoint ->
            addWaypoint(
                view,
                LatLong(
                    waypoint.point.coordinate.latitude,
                    waypoint.point.coordinate.longitude
                )
            )
        }
    }

    private fun addWaypoint(view: MapView, position: LatLong) {
        val graphics = AndroidGraphicFactory.INSTANCE
        val fill = graphics.createPaint().apply {
            setColor(0xFFFFA726.toInt())
            setStyle(Style.FILL)
        }
        val stroke = graphics.createPaint().apply {
            setColor(0xFFFFFFFF.toInt())
            setStrokeWidth(2f)
            setStyle(Style.STROKE)
        }
        view.layerManager.layers.add(Circle(position, 8f, fill, stroke))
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

    private fun dp(value: Int): Int =
        (value * resources.displayMetrics.density).toInt()

    override fun onDestroy() {
        stopGpsUpdates()
        mapView?.destroyAll()
        tileRendererLayer = null
        tileCache = null
        mapFile?.close()
        mapFile = null
        if (::placeStore.isInitialized) placeStore.close()
        super.onDestroy()
    }

    companion object {
        const val EXTRA_MAP_ID = "com.rastrox.app.maps.MAP_ID"
        const val EXTRA_ROUTE_ID = "com.rastrox.app.maps.ROUTE_ID"
        const val EXTRA_TARGET_LAT = "com.rastrox.app.maps.TARGET_LAT"
        const val EXTRA_TARGET_LON = "com.rastrox.app.maps.TARGET_LON"
        const val EXTRA_TARGET_NAME = "com.rastrox.app.maps.TARGET_NAME"
        private const val REQUEST_LOCATION_PERMISSION = 5101
        private const val REQUEST_RECORDING_PERMISSION = 5102
        private const val GPS_UPDATE_INTERVAL_MS = 1_000L
        private const val GPS_MIN_DISTANCE_METERS = 2f
        private const val MAX_GUIDANCE_ACCURACY_METERS = 60f
        private const val OFF_ROUTE_ENTER_METERS = 45.0
        private const val ON_ROUTE_REENTRY_METERS = 25.0
        private const val OFF_ROUTE_CONFIRMATION_FIXES = 3
        private const val ON_ROUTE_CONFIRMATION_FIXES = 2
    }
}
