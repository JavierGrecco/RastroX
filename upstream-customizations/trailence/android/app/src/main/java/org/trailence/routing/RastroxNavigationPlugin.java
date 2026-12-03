package org.trailence.routing;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.location.LocationManager;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;

@CapacitorPlugin(name = "RastroxNavigation")
public class RastroxNavigationPlugin extends Plugin {
  private static volatile RastroxNavigationPlugin instance;
  private static final int MAX_ROUTE_JSON_CHARS = 8 * 1024 * 1024;

  static void emitGuidanceEvent(JSObject event) {
    RastroxNavigationPlugin plugin = instance;
    if (plugin == null || event == null) return;
    try {
      plugin.notifyListeners("guidanceUpdate", event, true);
    } catch (Exception ignored) {
      // The native navigation service keeps working when the WebView is inactive.
    }
  }

  @PluginMethod
  public void startNavigation(PluginCall call) {
    instance = this;
    try {
      if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.ACCESS_FINE_LOCATION) !=
          PackageManager.PERMISSION_GRANTED) {
        call.reject("Para navegar con instrucciones precisas, permití la ubicación precisa en Android.");
        return;
      }
      LocationManager locationManager = (LocationManager) getContext().getSystemService(Context.LOCATION_SERVICE);
      if (locationManager == null || !locationManager.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
        call.reject("El GPS está desactivado. Activá la ubicación del teléfono antes de navegar.");
        return;
      }

      String mode = "activity".equals(call.getString("mode")) ? "activity" : "route";
      String activityType = call.getString("activityType");
      if (activityType == null || activityType.trim().isEmpty()) {
        activityType = "activity".equals(mode) ? "walking" : "driving";
      }
      activityType = RastroxActivityMetrics.from(activityType).id;
      String name = call.getString("name");
      if (name == null || name.trim().isEmpty()) name = "Recorrido";
      JSONArray segments = call.getData().optJSONArray("segments");
      JSONArray turnHints = call.getData().optJSONArray("turnHints");
      String segmentsJson = segments == null ? "[]" : segments.toString();
      String turnHintsJson = turnHints == null ? "[]" : turnHints.toString();
      if (segmentsJson.length() + turnHintsJson.length() > MAX_ROUTE_JSON_CHARS) {
        call.reject("El recorrido es demasiado grande para iniciar la navegación.");
        return;
      }
      if ("route".equals(mode)) {
        if (segments == null || segments.length() == 0) {
          call.reject("El recorrido no contiene una geometría GPS navegable.");
          return;
        }
        // Validate coordinate nesting and bounds before starting a foreground service.
        RastroxNavigationEngine.Route route = parseAndValidate(segments);
        if (route == null || route.totalDistanceMeters <= 0.5) {
          call.reject("El recorrido necesita al menos dos puntos GPS distintos.");
          return;
        }
      }

      Intent service = new Intent(getContext(), RastroxNavigationService.class);
      service.setAction(RastroxNavigationService.ACTION_START);
      service.putExtra("name", name == null ? "Recorrido" : name);
      service.putExtra("mode", mode);
      service.putExtra(RastroxNavigationService.KEY_ACTIVITY_TYPE, activityType);
      service.putExtra(RastroxNavigationService.KEY_SEGMENTS, segmentsJson);
      service.putExtra(RastroxNavigationService.KEY_TURN_HINTS, turnHintsJson);
      ContextCompat.startForegroundService(getContext(), service);

      JSObject result = new JSObject();
      result.put("started", true);
      result.put("mode", mode);
      result.put("language", "es-419");
      result.put("turnHints", turnHints == null ? 0 : turnHints.length());
      call.resolve(result);
    } catch (Exception error) {
      call.reject("No se pudo iniciar la navegación GPS.", error);
    }
  }

  private RastroxNavigationEngine.Route parseAndValidate(JSONArray source) throws Exception {
    java.util.List<java.util.List<RastroxNavigationEngine.Point>> segments = new java.util.ArrayList<>();
    int totalPoints = 0;
    for (int i = 0; i < source.length(); i++) {
      JSONArray segmentJson = source.optJSONArray(i);
      if (segmentJson == null) continue;
      java.util.List<RastroxNavigationEngine.Point> points = new java.util.ArrayList<>();
      for (int j = 0; j < segmentJson.length(); j++) {
        JSONArray coordinate = segmentJson.optJSONArray(j);
        if (coordinate == null || coordinate.length() < 2) continue;
        points.add(new RastroxNavigationEngine.Point(coordinate.getDouble(0), coordinate.getDouble(1)));
        totalPoints++;
        if (totalPoints > 60000) throw new IllegalArgumentException("El recorrido supera el límite de puntos GPS.");
      }
      if (points.size() >= 2) segments.add(points);
    }
    return RastroxNavigationEngine.create(segments);
  }

  @PluginMethod
  public void replaceNavigationRoute(PluginCall call) {
    instance = this;
    try {
      SharedPreferences prefs = getContext().getSharedPreferences(
        RastroxNavigationService.PREFS, android.content.Context.MODE_PRIVATE
      );
      if (!prefs.getBoolean(RastroxNavigationService.KEY_ACTIVE, false) ||
          prefs.getBoolean(RastroxNavigationService.KEY_PAUSED, false) ||
          !"route".equals(prefs.getString(RastroxNavigationService.KEY_MODE, "route"))) {
        call.reject("Solo se puede recalcular una ruta mientras la navegación por ruta está activa.");
        return;
      }
      JSONArray segments = call.getData().optJSONArray("segments");
      JSONArray turnHints = call.getData().optJSONArray("turnHints");
      String segmentsJson = segments == null ? "[]" : segments.toString();
      String turnHintsJson = turnHints == null ? "[]" : turnHints.toString();
      if (segmentsJson.length() + turnHintsJson.length() > MAX_ROUTE_JSON_CHARS) {
        call.reject("La ruta recalculada supera el tamaño máximo permitido.");
        return;
      }
      RastroxNavigationEngine.Route candidate = parseAndValidate(segments);
      if (candidate == null || candidate.totalDistanceMeters <= 0.5) {
        call.reject("La ruta recalculada no contiene dos puntos GPS distintos.");
        return;
      }
      Intent service = new Intent(getContext(), RastroxNavigationService.class);
      service.setAction(RastroxNavigationService.ACTION_REPLACE_ROUTE);
      service.putExtra(RastroxNavigationService.KEY_SEGMENTS, segmentsJson);
      service.putExtra(RastroxNavigationService.KEY_TURN_HINTS, turnHintsJson);
      getContext().startService(service);
      call.resolve(new JSObject().put("accepted", true));
    } catch (Exception error) {
      call.reject("No se pudo validar la ruta recalculada.", error);
    }
  }

  @PluginMethod
  public void pauseNavigation(PluginCall call) {
    instance = this;
    sendAction(RastroxNavigationService.ACTION_PAUSE);
    call.resolve(new JSObject().put("accepted", true));
  }

  @PluginMethod
  public void resumeNavigation(PluginCall call) {
    instance = this;
    sendAction(RastroxNavigationService.ACTION_RESUME);
    call.resolve(new JSObject().put("accepted", true));
  }

  @PluginMethod
  public void repeatInstruction(PluginCall call) {
    instance = this;
    sendAction(RastroxNavigationService.ACTION_REPEAT);
    call.resolve(new JSObject().put("accepted", true));
  }

  @PluginMethod
  public void stopNavigation(PluginCall call) {
    instance = this;
    sendAction(RastroxNavigationService.ACTION_STOP);
    call.resolve(new JSObject().put("accepted", true));
  }

  private void sendAction(String action) {
    Intent service = new Intent(getContext(), RastroxNavigationService.class);
    service.setAction(action);
    getContext().startService(service);
  }

  @PluginMethod
  public void getStatus(PluginCall call) {
    instance = this;
    SharedPreferences prefs = getContext().getSharedPreferences(
      RastroxNavigationService.PREFS, android.content.Context.MODE_PRIVATE
    );
    JSObject result = new JSObject();
    result.put("active", prefs.getBoolean(RastroxNavigationService.KEY_ACTIVE, false));
    result.put("paused", prefs.getBoolean(RastroxNavigationService.KEY_PAUSED, false));
    result.put("name", prefs.getString(RastroxNavigationService.KEY_NAME, ""));
    String mode = prefs.getString(RastroxNavigationService.KEY_MODE, "route");
    result.put("mode", mode);
    result.put("language", "es-419");
    result.put("voiceAvailable", prefs.getBoolean(RastroxNavigationService.KEY_VOICE_AVAILABLE, false));
    result.put("instruction", prefs.getString(RastroxNavigationService.KEY_INSTRUCTION, ""));
    result.put("distanceRemainingMeters", prefs.getFloat(RastroxNavigationService.KEY_DISTANCE_REMAINING, 0f));
    result.put("progress", prefs.getFloat(RastroxNavigationService.KEY_PROGRESS, 0f));
    result.put("offRoute", prefs.getBoolean(RastroxNavigationService.KEY_OFF_ROUTE, false));
    result.put("arrived", prefs.getBoolean(RastroxNavigationService.KEY_ARRIVED, false));
    result.put("activityType", prefs.getString(RastroxNavigationService.KEY_ACTIVITY_TYPE, "activity".equals(mode) ? "walking" : "driving"));
    result.put("distanceCoveredMeters", prefs.getFloat(RastroxNavigationService.KEY_DISTANCE_COVERED, 0f));
    result.put("currentSpeedMetersPerSecond", prefs.getFloat(RastroxNavigationService.KEY_CURRENT_SPEED, 0f));
    result.put("averageSpeedMetersPerSecond", prefs.getFloat(RastroxNavigationService.KEY_AVERAGE_SPEED, 0f));
    result.put("movingTimeSeconds", prefs.getFloat(RastroxNavigationService.KEY_MOVING_TIME, 0f));
    if (prefs.contains(RastroxNavigationService.KEY_CURRENT_FIX_TIME)) {
      result.put("currentLatitude", prefs.getFloat(RastroxNavigationService.KEY_CURRENT_LAT, 0f));
      result.put("currentLongitude", prefs.getFloat(RastroxNavigationService.KEY_CURRENT_LON, 0f));
      result.put("gpsAccuracyMeters", prefs.getFloat(RastroxNavigationService.KEY_CURRENT_ACCURACY, 999f));
      result.put("currentFixTimestampMs", prefs.getLong(RastroxNavigationService.KEY_CURRENT_FIX_TIME, 0L));
    }
    call.resolve(result);
  }

  @PluginMethod
  public void openVoiceSettings(PluginCall call) {
    try {
      Intent settings = new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA);
      if (settings.resolveActivity(getContext().getPackageManager()) == null) {
        settings = new Intent(Settings.ACTION_SETTINGS);
      }
      settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      getContext().startActivity(settings);
      call.resolve(new JSObject().put("opened", true));
    } catch (Exception error) {
      call.reject("No se pudieron abrir los ajustes de voz de Android.", error);
    }
  }
}
