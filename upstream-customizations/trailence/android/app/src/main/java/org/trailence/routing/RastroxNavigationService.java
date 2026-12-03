package org.trailence.routing;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.Looper;
import android.util.Log;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;

import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import org.trailence.RastroXTtsPlugin;
import org.trailence.RastroxVoicePolicy;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * Persistent GPS guidance for RastroX. Route geometry and all calculations are
 * local; no network request is made while following a route.
 */
public class RastroxNavigationService extends Service {
  static final String ACTION_START = "org.trailence.rastrox.navigation.START";
  static final String ACTION_PAUSE = "org.trailence.rastrox.navigation.PAUSE";
  static final String ACTION_RESUME = "org.trailence.rastrox.navigation.RESUME";
  static final String ACTION_STOP = "org.trailence.rastrox.navigation.STOP";
  static final String ACTION_REPEAT = "org.trailence.rastrox.navigation.REPEAT";
  static final String ACTION_REPLACE_ROUTE = "org.trailence.rastrox.navigation.REPLACE_ROUTE";

  static final String PREFS = "rastrox_live_navigation";
  static final String KEY_ACTIVE = "active";
  static final String KEY_PAUSED = "paused";
  static final String KEY_NAME = "name";
  static final String KEY_MODE = "mode";
  static final String KEY_LANGUAGE = "language";
  static final String KEY_VOICE_AVAILABLE = "voice_available";
  static final String KEY_INSTRUCTION = "instruction";
  static final String KEY_DISTANCE_REMAINING = "distance_remaining";
  static final String KEY_PROGRESS = "progress";
  static final String KEY_OFF_ROUTE = "off_route";
  static final String KEY_ARRIVED = "arrived";
  static final String KEY_SEGMENTS = "segments";
  static final String KEY_TURN_HINTS = "turn_hints";
  static final String KEY_DISTANCE_ALONG = "distance_along";
  static final String KEY_LAST_GPS_TIME = "last_gps_time";
  static final String KEY_CURRENT_LAT = "current_lat";
  static final String KEY_CURRENT_LON = "current_lon";
  static final String KEY_CURRENT_ACCURACY = "current_accuracy";
  static final String KEY_CURRENT_FIX_TIME = "current_fix_time";
  static final String KEY_ACTIVITY_TYPE = "activity_type";
  static final String KEY_DISTANCE_COVERED = "distance_covered";
  static final String KEY_CURRENT_SPEED = "current_speed_mps";
  static final String KEY_AVERAGE_SPEED = "average_speed_mps";
  static final String KEY_MOVING_TIME = "moving_time_seconds";
  static final String KEY_ROUTE_MEASURED_DISTANCE = "route_measured_distance";

  private static final String CHANNEL_ID = "rastrox-live-navigation";
  private static final int NOTIFICATION_ID = 48321;
  private static final float MAX_ACCEPTED_ACCURACY_METERS = 60f;
  private static final double OFF_ROUTE_ENTER_METERS = 45.0;
  private static final double ON_ROUTE_REENTRY_METERS = 25.0;
  private static final int OFF_ROUTE_CONFIRMATION_FIXES = 3;
  private static final int ON_ROUTE_CONFIRMATION_FIXES = 2;
  private static final double TURN_PREANNOUNCE_METERS = 250.0;
  private static final double TURN_NOW_METERS = 45.0;
  private static final double TURN_PASSED_GRACE_METERS = 50.0;
  private static final double ARRIVAL_METERS = 22.0;

  private final Set<String> preannouncedCues = new HashSet<>();
  private final Set<String> completedCues = new HashSet<>();
  private LocationManager locationManager;
  private LocationListener locationListener;
  private TextToSpeech textToSpeech;
  private RastroxNavigationEngine.Route route;
  private String mode = "route";
  private RastroxActivityMetrics.Type activityType = RastroxActivityMetrics.Type.WALKING;
  private String sessionName = "Recorrido";
  private String pendingSpeech;
  private String lastInstruction = "Seguí el recorrido marcado.";
  private String speechLanguage = "es-419";
  private boolean speechInitialized;
  private boolean speechInitializationPending;
  private String initializedVoiceId = "";
  private boolean speechAvailable;
  private boolean paused;
  private boolean offRoute;
  private boolean arrived;
  private double lastDistanceAlongMeters;
  private long lastAcceptedLocationTimeMs;
  private int offRouteFixes;
  private int onRouteFixes;
  private Location lastActivityLocation;
  private double activityDistanceMeters;
  private double nextActivitySplitMeters = ACTIVITY_SPLIT_METERS;
  private long lastNotificationAt;
  private double activityMovingTimeSeconds;
  private double activityCurrentSpeedMetersPerSecond;
  private double activitySmoothedSpeedMetersPerSecond;
  private double routeMovingTimeSeconds;
  private double routeCurrentSpeedMetersPerSecond;
  private double routeMeasuredDistanceMeters;

  private android.content.SharedPreferences preferences() {
    return getSharedPreferences(PREFS, MODE_PRIVATE);
  }

  @Override
  public void onCreate() {
    super.onCreate();
    locationManager = (LocationManager) getSystemService(LOCATION_SERVICE);
    createNotificationChannel();
  }

  @Override
  public int onStartCommand(Intent intent, int flags, int startId) {
    String action = intent == null ? null : intent.getAction();
    if (ACTION_START.equals(action)) {
      startSession(intent);
    } else if (ACTION_PAUSE.equals(action)) {
      pauseSession();
    } else if (ACTION_RESUME.equals(action)) {
      resumeSession();
    } else if (ACTION_REPEAT.equals(action)) {
      speak(lastInstruction);
    } else if (ACTION_REPLACE_ROUTE.equals(action)) {
      replaceActiveRoute(intent);
    } else if (ACTION_STOP.equals(action)) {
      stopSession();
      return START_NOT_STICKY;
    } else if (preferences().getBoolean(KEY_ACTIVE, false)) {
      restoreSession();
    } else {
      stopSelf();
      return START_NOT_STICKY;
    }
    return START_STICKY;
  }

  private void startSession(Intent intent) {
    if (!hasFineLocationPermission()) {
      publish("error", "Para navegar con precisión, permití la ubicación precisa en Android.");
      stopSelf();
      return;
    }
    try {
      ServiceCompat.startForeground(
        this,
        NOTIFICATION_ID,
        buildNotification("Preparando navegación GPS…"),
        ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION
      );
      sessionName = safeName(intent.getStringExtra("name"));
      mode = "activity".equals(intent.getStringExtra("mode")) ? "activity" : "route";
      String requestedActivityType = intent.getStringExtra(KEY_ACTIVITY_TYPE);
      if (requestedActivityType == null || requestedActivityType.trim().isEmpty()) {
        requestedActivityType = "activity".equals(mode) ? "walking" : "driving";
      }
      activityType = RastroxActivityMetrics.from(requestedActivityType);
      speechLanguage = "es-419";
      String segmentsJson = intent.getStringExtra(KEY_SEGMENTS);
      if (segmentsJson == null) segmentsJson = "[]";
      String turnHintsJson = intent.getStringExtra(KEY_TURN_HINTS);
      if (turnHintsJson == null) turnHintsJson = "[]";
      route = parseRoute(segmentsJson, turnHintsJson);
      if ("route".equals(mode) && (route == null || route.totalDistanceMeters <= 0.5)) {
        throw new IllegalArgumentException("El recorrido no tiene segmentos suficientes para navegar.");
      }
      paused = false;
      offRoute = false;
      arrived = false;
      lastDistanceAlongMeters = 0.0;
      lastAcceptedLocationTimeMs = 0L;
      offRouteFixes = 0;
      onRouteFixes = 0;
      preannouncedCues.clear();
      completedCues.clear();
      lastActivityLocation = null;
      activityDistanceMeters = 0;
      nextActivitySplitMeters = activityType.splitDistanceMeters;
      activityMovingTimeSeconds = 0;
      activityCurrentSpeedMetersPerSecond = 0;
      activitySmoothedSpeedMetersPerSecond = 0;
      routeMovingTimeSeconds = 0;
      routeCurrentSpeedMetersPerSecond = 0;
      routeMeasuredDistanceMeters = 0;
      lastInstruction = "Seguí el recorrido marcado.";
      preferences().edit()
        .putBoolean(KEY_ACTIVE, true)
        .putBoolean(KEY_PAUSED, false)
        .putString(KEY_NAME, sessionName)
        .putString(KEY_MODE, mode)
        .putString(KEY_ACTIVITY_TYPE, activityType.id)
        .putFloat(KEY_DISTANCE_COVERED, 0f)
        .putFloat(KEY_CURRENT_SPEED, 0f)
        .putFloat(KEY_AVERAGE_SPEED, 0f)
        .putFloat(KEY_MOVING_TIME, 0f)
        .putFloat(KEY_ROUTE_MEASURED_DISTANCE, 0f)
        .putString(KEY_LANGUAGE, speechLanguage)
        .putString(KEY_SEGMENTS, segmentsJson)
        .putString(KEY_TURN_HINTS, turnHintsJson)
        .putFloat(KEY_DISTANCE_ALONG, 0f)
        .putLong(KEY_LAST_GPS_TIME, 0L)
        .putBoolean(KEY_ARRIVED, false)
        .apply();
      initializeSpeech();
      requestGpsUpdates();
      updateNotification("Buscando señal GPS…");
      publish("starting", "Buscando señal GPS…");
      speak("Navegación iniciada. GPS activo.");
    } catch (Exception error) {
      Logger.error("RastroX navigation could not start", error);
      publish("error", error.getMessage() == null ? "No se pudo iniciar la navegación." : error.getMessage());
      stopSession();
    }
  }

  private void restoreSession() {
    if (!hasFineLocationPermission()) {
      publish("error", "La navegación se detuvo porque ya no está disponible el permiso de ubicación precisa.");
      stopSession();
      return;
    }
    try {
      ServiceCompat.startForeground(
        this,
        NOTIFICATION_ID,
        buildNotification("Recuperando navegación GPS…"),
        ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION
      );
      sessionName = safeName(preferences().getString(KEY_NAME, "Recorrido"));
      mode = "activity".equals(preferences().getString(KEY_MODE, "route")) ? "activity" : "route";
      String savedActivityType = preferences().getString(KEY_ACTIVITY_TYPE, null);
      if (savedActivityType == null || savedActivityType.trim().isEmpty()) {
        savedActivityType = "activity".equals(mode) ? "walking" : "driving";
      }
      activityType = RastroxActivityMetrics.from(savedActivityType);
      activityDistanceMeters = Math.max(0, preferences().getFloat(KEY_DISTANCE_COVERED, 0f));
      activityCurrentSpeedMetersPerSecond = Math.max(0, preferences().getFloat(KEY_CURRENT_SPEED, 0f));
      activityMovingTimeSeconds = Math.max(0, preferences().getFloat(KEY_MOVING_TIME, 0f));
      activitySmoothedSpeedMetersPerSecond = activityCurrentSpeedMetersPerSecond;
      routeMovingTimeSeconds = activityMovingTimeSeconds;
      routeMeasuredDistanceMeters = Math.max(0, preferences().getFloat(KEY_ROUTE_MEASURED_DISTANCE, 0f));
      nextActivitySplitMeters = (Math.floor(activityDistanceMeters / activityType.splitDistanceMeters) + 1) * activityType.splitDistanceMeters;
      speechLanguage = "es-419";
      paused = preferences().getBoolean(KEY_PAUSED, false);
      lastDistanceAlongMeters = Math.max(0.0, preferences().getFloat(KEY_DISTANCE_ALONG, 0f));
      lastAcceptedLocationTimeMs = Math.max(0L, preferences().getLong(KEY_LAST_GPS_TIME, 0L));
      route = parseRoute(
        preferences().getString(KEY_SEGMENTS, "[]"),
        preferences().getString(KEY_TURN_HINTS, "[]")
      );
      initializeSpeech();
      if (!paused) requestGpsUpdates();
      updateNotification(paused ? "Navegación pausada" : "Navegación recuperada");
      publish(paused ? "paused" : "active", paused ? "Navegación pausada" : "Navegación recuperada");
    } catch (Exception error) {
      Logger.error("RastroX navigation restore failed", error);
      stopSession();
    }
  }

  private void initializeSpeech() {
    if (textToSpeech != null) {
      textToSpeech.shutdown();
      textToSpeech = null;
    }
    speechInitialized = false;
    speechInitializationPending = false;
    speechAvailable = false;
    String selectedVoiceId = getSelectedVoiceId();
    initializedVoiceId = selectedVoiceId == null ? "" : selectedVoiceId;
    if (selectedVoiceId != null && !selectedVoiceId.isEmpty() &&
        !RastroXTtsPlugin.isAndroidVoiceId(selectedVoiceId)) {
      speechInitialized = true;
      speechAvailable = RastroXTtsPlugin.isRastroxVoiceAvailable(this, selectedVoiceId);
      preferences().edit().putBoolean(KEY_VOICE_AVAILABLE, speechAvailable).apply();
      publish("voice", speechAvailable
        ? "Voz offline RastroX lista."
        : "La voz RastroX seleccionada todavía no está instalada.");
      updateNotification(speechAvailable ? "GPS y voz offline RastroX activos" :
        "GPS activo · Instalá una voz RastroX en Ajustes");
      if (pendingSpeech != null && speechAvailable) {
        String message = pendingSpeech;
        pendingSpeech = null;
        speak(message);
      }
      return;
    }
    speechInitializationPending = true;
    textToSpeech = new TextToSpeech(getApplicationContext(), status -> {
      speechInitializationPending = false;
      speechInitialized = true;
      if (status == TextToSpeech.SUCCESS) {
        Voice voice = findOfflineLatinSpanishVoice(textToSpeech.getVoices(), selectedVoiceId);
        if (voice != null) {
          int result = textToSpeech.setVoice(voice);
          speechAvailable = result == TextToSpeech.SUCCESS;
          if (speechAvailable && (selectedVoiceId == null || selectedVoiceId.isEmpty())) {
            initializedVoiceId = "android:" + voice.getName();
            getSharedPreferences("rastrox_tts", MODE_PRIVATE).edit()
              .putString("selected_voice", initializedVoiceId).apply();
          }
          if (speechAvailable) {
            float selectedSpeed = getSharedPreferences("rastrox_tts", MODE_PRIVATE).getFloat("speed", 1.0f);
            textToSpeech.setSpeechRate(Math.max(0.75f, Math.min(1.35f, selectedSpeed)));
            textToSpeech.setPitch(1.0f);
          }
        }
      }
      preferences().edit().putBoolean(KEY_VOICE_AVAILABLE, speechAvailable).apply();
      publish("voice", speechAvailable
        ? "Voz offline en español latinoamericano lista."
        : "No hay una voz offline de español latinoamericano instalada.");
      updateNotification(speechAvailable ? "GPS y voz en español latino activos" :
        "GPS activo · Falta una voz offline es-419");
      if (speechAvailable && pendingSpeech != null) {
        String message = pendingSpeech;
        pendingSpeech = null;
        speak(message);
      }
    });
  }

  private Voice findOfflineLatinSpanishVoice(Set<Voice> availableVoices, String selectedVoiceId) {
    if (availableVoices == null || availableVoices.isEmpty()) return null;
    if (RastroXTtsPlugin.isAndroidVoiceId(selectedVoiceId)) {
      String requestedName = selectedVoiceId.substring("android:".length());
      for (Voice voice : availableVoices) {
        if (requestedName.equals(voice.getName()) &&
            RastroxVoicePolicy.isOfflineLatinAmericanSpanish(
              voice.getLocale() == null ? "" : voice.getLocale().toLanguageTag(),
              voice.isNetworkConnectionRequired())) {
          return voice;
        }
      }
      return null;
    }

    List<Voice> candidates = new ArrayList<>();
    for (Voice voice : availableVoices) {
      String languageTag = voice.getLocale() == null ? "" : voice.getLocale().toLanguageTag();
      if (RastroxVoicePolicy.isOfflineLatinAmericanSpanish(
          languageTag, voice.isNetworkConnectionRequired())) {
        candidates.add(voice);
      }
    }
    if (candidates.isEmpty()) return null;

    List<String> preferredRegions = Arrays.asList(
      "419", "AR", "MX", "CO", "US", "CL", "PE", "UY", "PY", "EC", "BO",
      "CR", "PA", "GT", "DO", "SV", "HN", "NI", "VE", "CU"
    );
    Collections.sort(candidates, (a, b) -> {
      Locale al = a.getLocale();
      Locale bl = b.getLocale();
      int ar = al == null ? preferredRegions.size() : preferredRegions.indexOf(al.getCountry().toUpperCase(Locale.ROOT));
      int br = bl == null ? preferredRegions.size() : preferredRegions.indexOf(bl.getCountry().toUpperCase(Locale.ROOT));
      if (ar < 0) ar = preferredRegions.size();
      if (br < 0) br = preferredRegions.size();
      if (ar != br) return Integer.compare(ar, br);
      return a.getName().compareToIgnoreCase(b.getName());
    });
    return candidates.get(0);
  }

  private void speak(String text) {
    if (text == null || text.trim().isEmpty()) return;
    lastInstruction = text;
    preferences().edit().putString(KEY_INSTRUCTION, text).apply();
    String selectedVoiceId = getSelectedVoiceId();
    if (selectedVoiceId != null && !selectedVoiceId.isEmpty() &&
        !RastroXTtsPlugin.isAndroidVoiceId(selectedVoiceId)) {
      if (!selectedVoiceId.equals(initializedVoiceId)) {
        pendingSpeech = text;
        initializeSpeech();
        return;
      }
      if (!RastroXTtsPlugin.isRastroxVoiceAvailable(this, selectedVoiceId)) {
        speechAvailable = false;
        publishCurrent("voice-unavailable", "La navegación GPS sigue activa, pero falta instalar la voz RastroX elegida.");
        return;
      }
      speechAvailable = true;
      RastroXTtsPlugin.speakOfflineForNavigation(getApplicationContext(), text);
      publishCurrent("instruction", text);
      return;
    }
    if (!selectedVoiceId.equals(initializedVoiceId) || textToSpeech == null) {
      pendingSpeech = text;
      if (!speechInitializationPending) initializeSpeech();
      return;
    }
    if (!speechInitialized) {
      pendingSpeech = text;
      return;
    }
    if (!speechAvailable || textToSpeech == null) {
      publishCurrent("voice-unavailable", "La navegación GPS sigue activa, pero la voz Android seleccionada no está disponible.");
      return;
    }
    try {
      Bundle params = new Bundle();
      textToSpeech.speak(text, TextToSpeech.QUEUE_ADD, params, UUID.randomUUID().toString());
      publishCurrent("instruction", text);
    } catch (Exception error) {
      Log.w("RastroXNavigation", "No se pudo reproducir la indicación por voz.", error);
    }
  }

  private String getSelectedVoiceId() {
    return getSharedPreferences("rastrox_tts", MODE_PRIVATE).getString("selected_voice", "");
  }

  private void requestGpsUpdates() {
    if (paused || !hasFineLocationPermission()) return;
    stopGpsUpdates();
    if (!locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
      updateNotification("GPS desactivado · Activá la ubicación del teléfono");
      publish("gps-disabled", "El GPS está desactivado. Activá la ubicación del teléfono.");
      return;
    }
    try {
      locationListener = new LocationListener() {
        @Override
        public void onLocationChanged(Location location) {
          processLocation(location);
        }
        @Override
        public void onProviderEnabled(String provider) {
          if (LocationManager.GPS_PROVIDER.equals(provider)) requestGpsUpdates();
        }
        @Override
        public void onProviderDisabled(String provider) {
          if (LocationManager.GPS_PROVIDER.equals(provider)) {
            updateNotification("GPS desactivado");
            publish("gps-disabled", "El GPS está desactivado. Activá la ubicación del teléfono.");
          }
        }
        @Override
        public void onStatusChanged(String provider, int status, Bundle extras) {}
      };
      locationManager.requestLocationUpdates(
        LocationManager.GPS_PROVIDER,
        1000L,
        2.0f,
        locationListener,
        Looper.getMainLooper()
      );
      publish("gps-waiting", "Esperando una posición GPS precisa…");
    } catch (SecurityException error) {
      publish("error", "Android no permitió acceder al GPS. Revisá los permisos de ubicación precisa.");
    } catch (Exception error) {
      Logger.error("RastroX GPS watcher failed", error);
      publish("error", "No se pudieron iniciar las actualizaciones GPS.");
    }
  }

  private void processLocation(Location location) {
    if (location == null || paused || !preferences().getBoolean(KEY_ACTIVE, false)) return;
    if (location.hasAccuracy() && location.getAccuracy() > MAX_ACCEPTED_ACCURACY_METERS) {
      publishCurrent("gps-low-accuracy", "La precisión GPS es baja. Esperando una posición mejor…");
      return;
    }
    preferences().edit()
      .putFloat(KEY_CURRENT_LAT, (float) location.getLatitude())
      .putFloat(KEY_CURRENT_LON, (float) location.getLongitude())
      .putFloat(KEY_CURRENT_ACCURACY, location.hasAccuracy() ? location.getAccuracy() : 999f)
      .putLong(KEY_CURRENT_FIX_TIME, System.currentTimeMillis())
      .apply();
    if ("activity".equals(mode)) {
      processActivityLocation(location);
      return;
    }
    long fixTimeMs = location.getTime();
    boolean firstRouteFix = lastAcceptedLocationTimeMs <= 0L;
    double maximumForwardMeters = firstRouteFix
      ? 300.0
      : maximumPlausibleAdvanceMeters(location);
    double previousAlongMeters = firstRouteFix ? 0.0 : lastDistanceAlongMeters;
    double previousAcceptedAlongMeters = lastDistanceAlongMeters;
    long previousAcceptedFixTimeMs = lastAcceptedLocationTimeMs;
    RastroxNavigationEngine.Guidance guidance = RastroxNavigationEngine.evaluate(
      route,
      new RastroxNavigationEngine.Point(location.getLatitude(), location.getLongitude()),
      previousAlongMeters,
      maximumForwardMeters
    );
    if (guidance == null) return;
    if (guidance.progressWindowMatched && guidance.distanceFromRouteMeters <= OFF_ROUTE_ENTER_METERS) {
      lastAcceptedLocationTimeMs = fixTimeMs > 0L ? fixTimeMs : System.currentTimeMillis();
      lastDistanceAlongMeters = Math.max(lastDistanceAlongMeters, guidance.distanceAlongRouteMeters);
      updateRouteMetrics(lastDistanceAlongMeters, lastAcceptedLocationTimeMs,
        previousAcceptedAlongMeters, previousAcceptedFixTimeMs, location.getAccuracy());
    }

    if (guidance.distanceFromRouteMeters > OFF_ROUTE_ENTER_METERS) {
      offRouteFixes++;
      onRouteFixes = 0;
      if (!offRoute && offRouteFixes >= OFF_ROUTE_CONFIRMATION_FIXES) {
        offRoute = true;
        speak("Te alejaste del recorrido. Volvé al trazado cuando sea seguro.");
      }
    } else if (guidance.distanceFromRouteMeters < ON_ROUTE_REENTRY_METERS) {
      onRouteFixes++;
      offRouteFixes = 0;
      if (offRoute && onRouteFixes >= ON_ROUTE_CONFIRMATION_FIXES) {
        offRoute = false;
        speak("Volviste al recorrido.");
      }
    } else {
      offRouteFixes = 0;
      onRouteFixes = 0;
    }

    if (!offRoute && !arrived && guidance.progressWindowMatched) {
      announceNextTurn(guidance.distanceAlongRouteMeters);
    }
    if (!arrived && guidance.distanceRemainingMeters <= ARRIVAL_METERS &&
        guidance.distanceFromRouteMeters <= 35.0) {
      arrived = true;
      preferences().edit().putBoolean(KEY_ARRIVED, true).apply();
      speak("Llegaste al final del recorrido.");
      updateNotification("Llegaste al destino");
    }

    preferences().edit()
      .putBoolean(KEY_OFF_ROUTE, offRoute)
      .putFloat(KEY_DISTANCE_REMAINING, (float) guidance.distanceRemainingMeters)
      .putFloat(KEY_DISTANCE_COVERED, (float) lastDistanceAlongMeters)
      .putFloat(KEY_CURRENT_SPEED, (float) routeCurrentSpeedMetersPerSecond)
      .putFloat(KEY_AVERAGE_SPEED, (float) averageRouteSpeed())
      .putFloat(KEY_MOVING_TIME, (float) routeMovingTimeSeconds)
      .putFloat(KEY_ROUTE_MEASURED_DISTANCE, (float) routeMeasuredDistanceMeters)
      .putFloat(KEY_PROGRESS, (float) guidance.progress)
      .putFloat(KEY_DISTANCE_ALONG, (float) lastDistanceAlongMeters)
      .putLong(KEY_LAST_GPS_TIME, lastAcceptedLocationTimeMs)
      .apply();
    boolean waitingForRouteStart = firstRouteFix && !guidance.progressWindowMatched &&
      guidance.distanceFromRouteMeters <= OFF_ROUTE_ENTER_METERS;
    String routeSummary = waitingForRouteStart
      ? "Estás cerca del trazado, pero no del punto de inicio. Acercate al comienzo para seguir el recorrido en sentido inicio → fin."
      : offRoute
        ? "Posible desvío · " + formatMeters(guidance.distanceFromRouteMeters) + " fuera del trazado"
        : "En recorrido · " + formatMeters(guidance.distanceRemainingMeters) + " restantes · " +
          RastroxActivityMetrics.label(activityType) + " · " +
          RastroxActivityMetrics.measurement(activityType, routeCurrentSpeedMetersPerSecond) +
          " · promedio " + RastroxActivityMetrics.measurement(activityType, averageRouteSpeed());
    publishCurrent(waitingForRouteStart ? "waiting-route-start" : (offRoute ? "off-route" : "on-route"), routeSummary);
    if (System.currentTimeMillis() - lastNotificationAt > 15000L) {
      lastNotificationAt = System.currentTimeMillis();
      updateNotification(offRoute ? "Posible desvío · " + formatMeters(guidance.distanceFromRouteMeters) :
        formatMeters(guidance.distanceRemainingMeters) + " restantes");
    }
  }

  private double maximumPlausibleAdvanceMeters(Location location) {
    if (lastAcceptedLocationTimeMs <= 0L) return Double.POSITIVE_INFINITY;
    long elapsedMs = location.getTime() - lastAcceptedLocationTimeMs;
    if (elapsedMs <= 0L) return 80.0;
    double elapsedSeconds = Math.min(300.0, elapsedMs / 1000.0);
    double accuracy = location.hasAccuracy() ? Math.min(60.0, location.getAccuracy()) : 30.0;
    // The maximum plausible advance follows the selected activity profile.
    // Accuracy contributes a small margin without controlling turn cues.
    return Math.min(7500.0, Math.max(80.0,
      elapsedSeconds * activityType.maximumSpeedMetersPerSecond + accuracy * 1.5 + 20.0));
  }

  private void announceNextTurn(double distanceAlongMeters) {
    if (route == null) return;
    for (RastroxNavigationEngine.TurnCue cue : route.cues) {
      String key = cue.getKey();
      if (completedCues.contains(key)) continue;
      double ahead = cue.distanceFromStartMeters - distanceAlongMeters;
      if (ahead < -TURN_PASSED_GRACE_METERS) {
        completedCues.add(key);
        continue;
      }
      if (ahead <= TURN_NOW_METERS) {
        completedCues.add(key);
        speak("Ahora, " + cue.instruction + ".");
        return;
      }
      if (ahead <= TURN_PREANNOUNCE_METERS && preannouncedCues.add(key)) {
        speak("En " + roundedDistance(ahead) + ", " + cue.instruction + ".");
        return;
      }
      if (ahead > TURN_PREANNOUNCE_METERS) return;
    }
  }

  private void processActivityLocation(Location location) {
    if (lastActivityLocation != null) {
      double distance = lastActivityLocation.distanceTo(location);
      long elapsedMs = location.getTime() - lastActivityLocation.getTime();
      double elapsedSeconds = elapsedMs / 1000.0;
      double accuracy = location.hasAccuracy() ? location.getAccuracy() : 30.0;
      if (RastroxActivityMetrics.isPlausibleInterval(activityType, distance, elapsedSeconds, accuracy)) {
        double segmentSpeed = distance / elapsedSeconds;
        if (location.hasSpeed() && Float.isFinite(location.getSpeed()) &&
            location.getSpeed() >= 0 && location.getSpeed() <= activityType.maximumSpeedMetersPerSecond) {
          segmentSpeed = (segmentSpeed * 0.7) + (location.getSpeed() * 0.3);
        }
        activityDistanceMeters += distance;
        activityMovingTimeSeconds += elapsedSeconds;
        activitySmoothedSpeedMetersPerSecond = activitySmoothedSpeedMetersPerSecond <= 0
          ? segmentSpeed : activitySmoothedSpeedMetersPerSecond * 0.65 + segmentSpeed * 0.35;
        activityCurrentSpeedMetersPerSecond = activitySmoothedSpeedMetersPerSecond;
      } else if (elapsedMs > 10000L || elapsedMs <= 0L) {
        activityCurrentSpeedMetersPerSecond = 0;
        activitySmoothedSpeedMetersPerSecond = 0;
      }
    }
    // Always re-anchor after a rejected fix; never bridge a GPS gap with a straight line.
    lastActivityLocation = new Location(location);
    while (activityDistanceMeters >= nextActivitySplitMeters) {
      speak(activitySplitAnnouncement());
      nextActivitySplitMeters += activityType.splitDistanceMeters;
    }
    double averageSpeed = activityMovingTimeSeconds > 0
      ? activityDistanceMeters / activityMovingTimeSeconds : 0;
    preferences().edit()
      .putFloat(KEY_DISTANCE_REMAINING, 0f)
      .putFloat(KEY_PROGRESS, 0f)
      .putFloat(KEY_DISTANCE_COVERED, (float) activityDistanceMeters)
      .putFloat(KEY_CURRENT_SPEED, (float) activityCurrentSpeedMetersPerSecond)
      .putFloat(KEY_AVERAGE_SPEED, (float) averageSpeed)
      .putFloat(KEY_MOVING_TIME, (float) activityMovingTimeSeconds)
      .apply();
    String summary = activitySummary(activityDistanceMeters, activityCurrentSpeedMetersPerSecond, averageSpeed);
    publishCurrent("activity", summary);
    if (System.currentTimeMillis() - lastNotificationAt > 15000L) {
      lastNotificationAt = System.currentTimeMillis();
      updateNotification(summary);
    }
  }

  private void updateRouteMetrics(double distanceAlongMeters, long fixTimeMs,
                                  double previousDistanceMeters, long previousFixTimeMs,
                                  float accuracyMeters) {
    if (previousFixTimeMs > 0 && fixTimeMs > previousFixTimeMs) {
      double elapsedSeconds = (fixTimeMs - previousFixTimeMs) / 1000.0;
      double deltaMeters = Math.max(0, distanceAlongMeters - previousDistanceMeters);
      if (RastroxActivityMetrics.isPlausibleInterval(activityType, deltaMeters, elapsedSeconds, accuracyMeters)) {
        routeMovingTimeSeconds += elapsedSeconds;
        routeMeasuredDistanceMeters += deltaMeters;
        routeCurrentSpeedMetersPerSecond = deltaMeters / elapsedSeconds;
      } else if (elapsedSeconds > 10 || elapsedSeconds <= 0) {
        routeCurrentSpeedMetersPerSecond = 0;
      }
    }
  }

  private double averageRouteSpeed() {
    return routeMovingTimeSeconds > 0 ? routeMeasuredDistanceMeters / routeMovingTimeSeconds : 0;
  }

  private String activitySplitAnnouncement() {
    return "Llevás " + formatKilometers(activityDistanceMeters) + " kilómetros. " +
      RastroxActivityMetrics.measurement(activityType, activityCurrentSpeedMetersPerSecond) + ".";
  }

  private String activitySummary(double distanceMeters, double currentSpeed, double averageSpeed) {
    return "Actividad GPS · " + RastroxActivityMetrics.label(activityType) + " · " +
      formatKilometers(distanceMeters) + " km · " +
      RastroxActivityMetrics.measurement(activityType, currentSpeed) + " · promedio " +
      RastroxActivityMetrics.measurement(activityType, averageSpeed);
  }

  private RastroxNavigationEngine.Route parseRoute(String json, String hintsJson) throws JSONException {
    JSONArray root = new JSONArray(json == null ? "[]" : json);
    List<List<RastroxNavigationEngine.Point>> segments = new ArrayList<>();
    List<RastroxNavigationEngine.Instruction> instructions = new ArrayList<>();
    JSONArray hints = new JSONArray(hintsJson == null ? "[]" : hintsJson);
    for (int i = 0; i < hints.length() && i < 5000; i++) {
      JSONObject hint = hints.optJSONObject(i);
      if (hint == null) continue;
      double latitude = hint.optDouble("latitude", Double.NaN);
      double longitude = hint.optDouble("longitude", Double.NaN);
      if (!Double.isFinite(latitude) || !Double.isFinite(longitude)) continue;
      instructions.add(new RastroxNavigationEngine.Instruction(
        latitude,
        longitude,
        hint.optString("command", ""),
        hint.optInt("exitNumber", 0),
        hint.optInt("trackIndex", -1),
        hint.optDouble("angle", 0.0),
        hint.optDouble("distanceToNextMeters", 0.0),
        hint.optString("message", "")
      ));
    }
    int totalPoints = 0;
    for (int i = 0; i < root.length(); i++) {
      JSONArray sourceSegment = root.optJSONArray(i);
      if (sourceSegment == null) continue;
      List<RastroxNavigationEngine.Point> segment = new ArrayList<>();
      for (int j = 0; j < sourceSegment.length(); j++) {
        JSONArray coordinate = sourceSegment.optJSONArray(j);
        if (coordinate == null || coordinate.length() < 2) continue;
        double latitude = coordinate.getDouble(0);
        double longitude = coordinate.getDouble(1);
        segment.add(new RastroxNavigationEngine.Point(latitude, longitude));
        totalPoints++;
        if (totalPoints > 60000) throw new IllegalArgumentException("El recorrido supera el límite de puntos para navegación.");
      }
      if (segment.size() >= 2) segments.add(segment);
    }
    return RastroxNavigationEngine.create(segments, instructions);
  }

  private void replaceActiveRoute(Intent intent) {
    if (!preferences().getBoolean(KEY_ACTIVE, false) || paused || !"route".equals(mode)) return;
    try {
      String segmentsJson = intent == null ? null : intent.getStringExtra(KEY_SEGMENTS);
      String hintsJson = intent == null ? null : intent.getStringExtra(KEY_TURN_HINTS);
      if (segmentsJson == null || segmentsJson.length() > 8 * 1024 * 1024 ||
          hintsJson != null && hintsJson.length() > 2 * 1024 * 1024) {
        throw new IllegalArgumentException("La ruta recalculada supera el tamaño permitido.");
      }
      if (hintsJson == null) hintsJson = "[]";
      RastroxNavigationEngine.Route replacement = parseRoute(segmentsJson, hintsJson);
      if (replacement == null || replacement.totalDistanceMeters <= 0.5) {
        throw new IllegalArgumentException("La ruta recalculada no tiene geometría GPS suficiente.");
      }
      route = replacement;
      offRoute = false;
      arrived = false;
      lastDistanceAlongMeters = 0.0;
      lastAcceptedLocationTimeMs = 0L;
      offRouteFixes = 0;
      onRouteFixes = 0;
      preannouncedCues.clear();
      completedCues.clear();
      lastInstruction = "Seguí la ruta recalculada.";
      preferences().edit()
        .putString(KEY_SEGMENTS, segmentsJson)
        .putString(KEY_TURN_HINTS, hintsJson)
        .putBoolean(KEY_OFF_ROUTE, false)
        .putBoolean(KEY_ARRIVED, false)
        .putFloat(KEY_DISTANCE_REMAINING, (float) replacement.totalDistanceMeters)
        .putFloat(KEY_PROGRESS, 0f)
        .putFloat(KEY_DISTANCE_ALONG, 0f)
        .putLong(KEY_LAST_GPS_TIME, 0L)
        .putString(KEY_INSTRUCTION, lastInstruction)
        .apply();
      speak("Ruta recalculada. Seguimos hacia el destino.");
      updateNotification("Ruta recalculada · navegación activa");
      publishCurrent("route-recalculated", "Ruta recalculada por calles. Seguí las nuevas indicaciones.");
    } catch (Exception error) {
      Logger.error("RastroX street-only reroute was rejected", error);
      publishCurrent("reroute-rejected", error.getMessage() == null
        ? "No se pudo aplicar el desvío; seguí el recorrido original." : error.getMessage());
    }
  }

  private void pauseSession() {
    if (!preferences().getBoolean(KEY_ACTIVE, false) || paused) return;
    paused = true;
    stopGpsUpdates();
    preferences().edit().putBoolean(KEY_PAUSED, true).apply();
    speak("Navegación pausada.");
    updateNotification("Navegación pausada");
    publish("paused", "Navegación pausada");
  }

  private void resumeSession() {
    if (!preferences().getBoolean(KEY_ACTIVE, false) || !paused) return;
    paused = false;
    preferences().edit().putBoolean(KEY_PAUSED, false).apply();
    requestGpsUpdates();
    speak("Navegación reanudada.");
    updateNotification("Navegación activa");
    publish("active", "Navegación reanudada");
  }

  private void stopSession() {
    stopGpsUpdates();
    RastroXTtsPlugin.stopNavigationSpeech();
    if (textToSpeech != null) {
      try { textToSpeech.stop(); } catch (Exception ignored) {}
      textToSpeech.shutdown();
      textToSpeech = null;
    }
    speechAvailable = false;
    speechInitialized = false;
    preferences().edit()
      .putBoolean(KEY_ACTIVE, false)
      .putBoolean(KEY_PAUSED, false)
      .putBoolean(KEY_OFF_ROUTE, false)
      .putBoolean(KEY_ARRIVED, false)
      .putFloat(KEY_DISTANCE_ALONG, 0f)
      .putFloat(KEY_DISTANCE_COVERED, 0f)
      .putFloat(KEY_CURRENT_SPEED, 0f)
      .putFloat(KEY_AVERAGE_SPEED, 0f)
      .putFloat(KEY_MOVING_TIME, 0f)
      .putFloat(KEY_ROUTE_MEASURED_DISTANCE, 0f)
      .putLong(KEY_LAST_GPS_TIME, 0L)
      .apply();
    lastDistanceAlongMeters = 0.0;
    lastAcceptedLocationTimeMs = 0L;
    activityDistanceMeters = 0;
    activityMovingTimeSeconds = 0;
    activityCurrentSpeedMetersPerSecond = 0;
    routeMovingTimeSeconds = 0;
    routeCurrentSpeedMetersPerSecond = 0;
    publish("stopped", "Navegación finalizada.");
    stopForeground(STOP_FOREGROUND_REMOVE);
    stopSelf();
  }

  private void stopGpsUpdates() {
    if (locationManager != null && locationListener != null) {
      try { locationManager.removeUpdates(locationListener); } catch (SecurityException ignored) {}
      locationListener = null;
    }
  }

  private boolean hasFineLocationPermission() {
    return ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) ==
      PackageManager.PERMISSION_GRANTED;
  }

  private void createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      NotificationChannel channel = new NotificationChannel(
        CHANNEL_ID,
        "Navegación GPS y voz",
        NotificationManager.IMPORTANCE_LOW
      );
      channel.setDescription("Seguimiento GPS e instrucciones de navegación en español latinoamericano.");
      channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
      NotificationManager manager = getSystemService(NotificationManager.class);
      if (manager != null) manager.createNotificationChannel(channel);
    }
  }

  private Notification buildNotification(String text) {
    Intent openApp = new Intent(this, org.trailence.MainActivity.class);
    openApp.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    PendingIntent contentIntent = PendingIntent.getActivity(
      this, 48321, openApp, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
    );
    return new NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(android.R.drawable.ic_menu_mylocation)
      .setContentTitle("RastroX · Navegación en vivo")
      .setContentText(text)
      .setContentIntent(contentIntent)
      .setCategory(NotificationCompat.CATEGORY_NAVIGATION)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .build();
  }

  private void updateNotification(String text) {
    if (!preferences().getBoolean(KEY_ACTIVE, false)) return;
    NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
    if (manager != null) manager.notify(NOTIFICATION_ID, buildNotification(text));
  }

  private void publish(String status, String message) {
    preferences().edit()
      .putString(KEY_INSTRUCTION, message == null ? "" : message)
      .putBoolean(KEY_VOICE_AVAILABLE, speechAvailable)
      .apply();
    JSObject result = new JSObject();
    result.put("active", preferences().getBoolean(KEY_ACTIVE, false));
    result.put("paused", paused);
    result.put("status", status);
    result.put("message", message == null ? "" : message);
    result.put("name", sessionName);
    result.put("mode", mode);
    result.put("language", speechLanguage);
    result.put("voiceAvailable", speechAvailable);
    result.put("instruction", lastInstruction == null ? "" : lastInstruction);
    result.put("distanceRemainingMeters", preferences().getFloat(KEY_DISTANCE_REMAINING, 0f));
    result.put("progress", preferences().getFloat(KEY_PROGRESS, 0f));
    result.put("offRoute", offRoute);
    result.put("arrived", arrived);
    result.put("activityType", activityType.id);
    result.put("distanceCoveredMeters", preferences().getFloat(KEY_DISTANCE_COVERED, 0f));
    result.put("currentSpeedMetersPerSecond", preferences().getFloat(KEY_CURRENT_SPEED, 0f));
    result.put("averageSpeedMetersPerSecond", preferences().getFloat(KEY_AVERAGE_SPEED, 0f));
    result.put("movingTimeSeconds", preferences().getFloat(KEY_MOVING_TIME, 0f));
    if (preferences().contains(KEY_CURRENT_FIX_TIME)) {
      result.put("currentLatitude", preferences().getFloat(KEY_CURRENT_LAT, 0f));
      result.put("currentLongitude", preferences().getFloat(KEY_CURRENT_LON, 0f));
      result.put("gpsAccuracyMeters", preferences().getFloat(KEY_CURRENT_ACCURACY, 999f));
      result.put("currentFixTimestampMs", preferences().getLong(KEY_CURRENT_FIX_TIME, 0L));
    }
    RastroxNavigationPlugin.emitGuidanceEvent(result);
  }

  private void publishCurrent(String status, String message) {
    publish(status, message);
  }

  private String safeName(String value) {
    if (value == null || value.trim().isEmpty()) return "Recorrido";
    String cleaned = value.trim();
    return cleaned.length() > 100 ? cleaned.substring(0, 100) : cleaned;
  }

  private String formatMeters(double meters) {
    if (meters >= 1000) return formatKilometers(meters) + " km";
    return Math.round(meters) + " metros";
  }

  private String roundedDistance(double meters) {
    long rounded = Math.max(50, Math.round(meters / 50.0) * 50);
    return rounded + " metros";
  }

  private String formatKilometers(double meters) {
    DecimalFormatSymbols symbols = new DecimalFormatSymbols(new Locale("es", "AR"));
    DecimalFormat format = new DecimalFormat("0.0", symbols);
    return format.format(meters / 1000.0);
  }

  @Override
  public IBinder onBind(Intent intent) {
    return null;
  }

  @Override
  public void onDestroy() {
    stopGpsUpdates();
    RastroXTtsPlugin.stopNavigationSpeech();
    if (textToSpeech != null) {
      try { textToSpeech.stop(); } catch (Exception ignored) {}
      textToSpeech.shutdown();
      textToSpeech = null;
    }
    super.onDestroy();
  }
}
