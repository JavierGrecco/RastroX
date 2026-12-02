package com.rastrox.app.recording

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import com.rastrox.app.MainActivity
import com.rastrox.app.navigation.GeoPoint
import com.rastrox.app.navigation.TrackGuidanceEngine
import java.io.File
import java.time.Instant
import java.util.Locale
import java.util.UUID

/**
 * Foreground GPS recording service.
 *
 * It must be started from the visible map Activity after location permission
 * was granted. It uses GPS_PROVIDER only and writes each accepted fix to GPX.
 */
class TrackRecordingService : Service() {
    private var locationManager: LocationManager? = null
    private var writer: GpxTrackWriter? = null
    private var activeFile: File? = null
    private var routeId: String? = null
    private var routeName: String? = null
    private var paused = false
    private var lastPoint: GeoPoint? = null
    private var lastPointTimeMillis = 0L
    private var lastNotificationUpdateMillis = 0L

    private val preferences by lazy {
        getSharedPreferences(RecordingContract.PREFS_NAME, MODE_PRIVATE)
    }

    private val locationListener = object : LocationListener {
        override fun onLocationChanged(location: Location) {
            appendLocation(location)
        }

        override fun onProviderEnabled(provider: String) {
            if (provider == LocationManager.GPS_PROVIDER && !paused) {
                startGpsUpdates()
                updateNotification("GPS activado; esperando una posición...")
            }
        }

        override fun onProviderDisabled(provider: String) {
            if (provider == LocationManager.GPS_PROVIDER) {
                updateNotification("GPS desactivado. Activá la ubicación del teléfono.")
            }
        }

        @Deprecated("Provider status is not required for recording")
        override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) = Unit
    }

    override fun onCreate() {
        super.onCreate()
        locationManager = getSystemService(LOCATION_SERVICE) as LocationManager
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action ?: ACTION_RESTORE) {
            RecordingContract.ACTION_START -> {
                val name = intent?.getStringExtra(RecordingContract.EXTRA_ROUTE_NAME)
                    ?.takeIf { it.isNotBlank() } ?: "Salida GPS"
                startNewRecording(name)
            }
            RecordingContract.ACTION_PAUSE -> pauseRecording()
            RecordingContract.ACTION_RESUME -> resumeRecording()
            RecordingContract.ACTION_STOP -> {
                stopRecording()
                return START_NOT_STICKY
            }
            ACTION_RESTORE -> restoreRecording()
        }
        return START_STICKY
    }

    private fun startNewRecording(name: String) {
        if (isActive()) {
            updateNotification(if (paused) "Grabación pausada" else "Grabación en curso")
            return
        }
        if (!hasLocationPermission()) {
            stopSelf()
            return
        }

        val initialNotification = buildNotification("Preparando grabación GPS...")
        try {
            promoteToForeground(initialNotification)
        } catch (_: SecurityException) {
            stopSelf()
            return
        }

        try {
            val directory = File(filesDir, "routes")
            check(directory.exists() || directory.mkdirs()) {
                "No se pudo crear la biblioteca de recorridos"
            }
            val id = UUID.randomUUID().toString()
            val file = File(directory, "$id.gpx")
            File(directory, "$id.name").writeText(name, Charsets.UTF_8)

            val gpxWriter = GpxTrackWriter(file)
            gpxWriter.create(name)

            routeId = id
            routeName = name
            activeFile = file
            writer = gpxWriter
            paused = false
            lastPoint = null
            lastPointTimeMillis = 0L

            persistState(active = true, isPaused = false, segmentOpen = true)
            requestGpsUpdates()
            updateNotification("Grabando: $name")
            broadcastStateChanged()
        } catch (exception: Exception) {
            stopRecording()
        }
    }

    private fun restoreRecording() {
        if (!hasLocationPermission() || !ensureSessionLoaded()) {
            clearRecordingState()
            stopSelf()
            return
        }

        try {
            promoteToForeground(
                buildNotification(if (paused) "Grabación pausada" else "Recuperando grabación GPS...")
            )
            if (!paused) requestGpsUpdates()
            broadcastStateChanged()
        } catch (_: Exception) {
            stopRecording()
        }
    }

    /**
     * Notification actions can recreate a previously killed sticky service.
     * Reload its file and state before applying pause, resume or stop.
     */
    private fun ensureSessionLoaded(): Boolean {
        if (writer != null) return true
        if (!preferences.getBoolean(RecordingContract.KEY_ACTIVE, false)) return false

        val id = preferences.getString(RecordingContract.KEY_ROUTE_ID, null)
        val name = preferences.getString(RecordingContract.KEY_ROUTE_NAME, "Salida GPS")
        if (id.isNullOrBlank() || !UUID_REGEX.matches(id)) return false
        val file = File(File(filesDir, "routes"), "$id.gpx")
        if (!file.isFile) return false

        routeId = id
        routeName = name
        activeFile = file
        paused = preferences.getBoolean(RecordingContract.KEY_PAUSED, false)
        writer = GpxTrackWriter(file).apply {
            attachExisting(preferences.getBoolean(RecordingContract.KEY_SEGMENT_OPEN, false))
        }
        return true
    }

    private fun ensureForegroundForExistingSession() {
        if (hasLocationPermission()) {
            promoteToForeground(
                buildNotification(if (paused) "Grabación pausada" else "Grabación en curso")
            )
        }
    }

    private fun pauseRecording() {
        if (!isActive()) return
        if (!ensureSessionLoaded()) {
            clearRecordingState()
            stopSelf()
            return
        }
        if (writer == null) return
        ensureForegroundForExistingSession()
        if (paused) return
        stopGpsUpdates()
        writer?.closeSegment()
        paused = true
        persistState(active = true, isPaused = true, segmentOpen = false)
        updateNotification("Grabación pausada")
        broadcastStateChanged()
    }

    private fun resumeRecording() {
        if (!isActive()) return
        if (!ensureSessionLoaded()) {
            clearRecordingState()
            stopSelf()
            return
        }
        ensureForegroundForExistingSession()
        if (!paused) return
        if (!hasLocationPermission()) {
            updateNotification("Falta permiso de ubicación")
            return
        }
        try {
            writer?.beginSegment()
            paused = false
            persistState(active = true, isPaused = false, segmentOpen = true)
            requestGpsUpdates()
            updateNotification("Grabando: " + (routeName ?: "Salida GPS"))
            broadcastStateChanged()
        } catch (_: Exception) {
            stopRecording()
        }
    }

    private fun stopRecording() {
        if (isActive() && writer == null && ensureSessionLoaded()) {
            runCatching { ensureForegroundForExistingSession() }
        }
        stopGpsUpdates()
        runCatching { writer?.finish() }
        writer = null
        clearRecordingState()
        broadcastStateChanged()
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun clearRecordingState() {
        activeFile = null
        routeId = null
        routeName = null
        paused = false
        lastPoint = null
        lastPointTimeMillis = 0L
        preferences.edit()
            .putBoolean(RecordingContract.KEY_ACTIVE, false)
            .putBoolean(RecordingContract.KEY_PAUSED, false)
            .putBoolean(RecordingContract.KEY_SEGMENT_OPEN, false)
            .remove(RecordingContract.KEY_ROUTE_ID)
            .remove(RecordingContract.KEY_ROUTE_NAME)
            .apply()
    }

    private fun requestGpsUpdates() {
        if (!hasLocationPermission()) {
            updateNotification("Falta permiso de ubicación")
            return
        }
        val manager = locationManager ?: return
        val enabled = runCatching {
            manager.isProviderEnabled(LocationManager.GPS_PROVIDER)
        }.getOrDefault(false)
        if (!enabled) {
            updateNotification("GPS apagado. Activá la ubicación del teléfono.")
            return
        }

        try {
            @Suppress("MissingPermission")
            val lastKnown = manager.getLastKnownLocation(LocationManager.GPS_PROVIDER)
            if (lastKnown != null) appendLocation(lastKnown)

            @Suppress("MissingPermission")
            manager.requestLocationUpdates(
                LocationManager.GPS_PROVIDER,
                GPS_INTERVAL_MILLIS,
                GPS_MIN_DISTANCE_METERS,
                locationListener,
                Looper.getMainLooper()
            )
        } catch (_: SecurityException) {
            updateNotification("Android no concedió permiso para GPS")
        } catch (_: IllegalArgumentException) {
            updateNotification("GPS no disponible en este dispositivo")
        }
    }

    private fun appendLocation(location: Location) {
        if (!isActive() || paused) return
        if (!location.latitude.isFinite() || !location.longitude.isFinite()) return
        if (location.hasAccuracy() && location.accuracy > MAX_ACCEPTED_ACCURACY_METERS) return

        val point = runCatching { GeoPoint(location.latitude, location.longitude) }.getOrNull() ?: return
        val now = location.time.takeIf { it > 0L } ?: System.currentTimeMillis()
        val previous = lastPoint
        if (previous != null) {
            val meters = TrackGuidanceEngine.distance(previous, point)
            val elapsed = now - lastPointTimeMillis
            if (meters < MIN_POINT_DISTANCE_METERS && elapsed < MAX_POINT_INTERVAL_MILLIS) return
        }

        try {
            writer?.appendPoint(
                latitude = point.latitude,
                longitude = point.longitude,
                elevationMeters = if (location.hasAltitude()) location.altitude else null,
                recordedAt = Instant.ofEpochMilli(now)
            )
            lastPoint = point
            lastPointTimeMillis = now

            if (now - lastNotificationUpdateMillis >= NOTIFICATION_UPDATE_INTERVAL_MILLIS) {
                updateNotification(
                    if (location.hasAccuracy()) {
                        String.format(Locale.getDefault(), "Grabando GPS · precisión ± %.0f m", location.accuracy)
                    } else {
                        "Grabando posición GPS"
                    }
                )
                lastNotificationUpdateMillis = now
            }
        } catch (_: Exception) {
            stopRecording()
        }
    }

    private fun hasLocationPermission(): Boolean =
        ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.ACCESS_FINE_LOCATION
        ) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.ACCESS_COARSE_LOCATION
            ) == PackageManager.PERMISSION_GRANTED

    private fun isActive(): Boolean =
        preferences.getBoolean(RecordingContract.KEY_ACTIVE, false)

    private fun persistState(active: Boolean, isPaused: Boolean, segmentOpen: Boolean) {
        preferences.edit()
            .putBoolean(RecordingContract.KEY_ACTIVE, active)
            .putBoolean(RecordingContract.KEY_PAUSED, isPaused)
            .putBoolean(RecordingContract.KEY_SEGMENT_OPEN, segmentOpen)
            .putString(RecordingContract.KEY_ROUTE_ID, routeId)
            .putString(RecordingContract.KEY_ROUTE_NAME, routeName)
            .apply()
    }

    private fun promoteToForeground(notification: Notification) {
        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION
        } else {
            0
        }
        ServiceCompat.startForeground(this, NOTIFICATION_ID, notification, type)
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val channel = NotificationChannel(
            CHANNEL_ID,
            "Grabación GPS",
            NotificationManager.IMPORTANCE_LOW
        ).apply {
            description = "Muestra cuándo RastroX está registrando una salida GPS."
            setShowBadge(false)
        }
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }

    private fun buildNotification(message: String): Notification {
        val openApp = PendingIntent.getActivity(
            this,
            REQUEST_OPEN_APP,
            Intent(this, MainActivity::class.java).apply {
                flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            },
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setContentTitle("RastroX · Grabación GPS")
            .setContentText(message)
            .setContentIntent(openApp)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)

        if (isActive()) {
            val action = if (paused) RecordingContract.ACTION_RESUME else RecordingContract.ACTION_PAUSE
            val label = if (paused) "Reanudar" else "Pausar"
            builder.addAction(
                0,
                label,
                servicePendingIntent(action, REQUEST_TOGGLE)
            )
            builder.addAction(
                0,
                "Finalizar",
                servicePendingIntent(RecordingContract.ACTION_STOP, REQUEST_STOP)
            )
        }
        return builder.build()
    }

    private fun servicePendingIntent(action: String, requestCode: Int): PendingIntent {
        val intent = Intent(this, TrackRecordingService::class.java).setAction(action)
        return PendingIntent.getService(
            this,
            requestCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    private fun updateNotification(message: String) {
        val notification = buildNotification(message)
        getSystemService(NotificationManager::class.java).notify(NOTIFICATION_ID, notification)
    }

    private fun broadcastStateChanged() {
        sendBroadcast(
            Intent(RecordingContract.ACTION_STATE_CHANGED)
                .setPackage(packageName)
        )
    }

    private fun stopGpsUpdates() {
        runCatching { locationManager?.removeUpdates(locationListener) }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onDestroy() {
        stopGpsUpdates()
        // Keep the GPX session recoverable if Android recreates this sticky service.
        writer = null
        super.onDestroy()
    }

    private companion object {
        const val CHANNEL_ID = "rastrox_gps_recording"
        const val NOTIFICATION_ID = 8701
        const val REQUEST_OPEN_APP = 8702
        const val REQUEST_TOGGLE = 8703
        const val REQUEST_STOP = 8704

        const val ACTION_RESTORE = "com.rastrox.app.recording.RESTORE"
        const val GPS_INTERVAL_MILLIS = 1_000L
        const val GPS_MIN_DISTANCE_METERS = 2f
        const val MAX_ACCEPTED_ACCURACY_METERS = 60f
        const val MIN_POINT_DISTANCE_METERS = 2.0
        const val MAX_POINT_INTERVAL_MILLIS = 5_000L
        const val NOTIFICATION_UPDATE_INTERVAL_MILLIS = 15_000L
        val UUID_REGEX = Regex("[0-9a-fA-F-]{36}")
    }
}
