package org.trailence.routing;

import android.content.res.AssetManager;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import btools.router.FormatJson;
import btools.router.OsmNodeNamed;
import btools.router.OsmTrack;
import btools.router.RoutingContext;
import btools.router.RoutingEngine;
import btools.router.RoutingParamCollector;

@CapacitorPlugin(name = "RastroxBRouter")
public class RastroxBRouterPlugin extends Plugin {

  private static final String ENGINE_VERSION = "1.7.10";
  private static final String PROFILE_ASSET_DIR = "rastrox/brouter/profiles2";
  private static final String[] SUPPORTED_PROFILES = new String[] {
    "trekking", "fastbike", "gravel", "mtb"
  };
  private static final Set<String> PROFILE_ALLOWLIST = new HashSet<>(Arrays.asList(SUPPORTED_PROFILES));
  private final ExecutorService routingExecutor = Executors.newSingleThreadExecutor();

  private static final class RouterPaths {
    final File root;
    final File profiles;
    final File segments;

    RouterPaths(File root, File profiles, File segments) {
      this.root = root;
      this.profiles = profiles;
      this.segments = segments;
    }
  }

  @PluginMethod
  public void getStatus(PluginCall call) {
    try {
      RouterPaths paths = ensureRouterPaths();
      File[] segmentFiles = paths.segments.listFiles((dir, name) -> name.toLowerCase().endsWith(".rd5"));
      int segmentCount = segmentFiles == null ? 0 : segmentFiles.length;
      JSArray profiles = new JSArray();
      for (String profile : SUPPORTED_PROFILES) {
        if (new File(paths.profiles, profile + ".brf").isFile()) profiles.put(profile);
      }
      JSObject result = new JSObject();
      result.put("engineVersion", ENGINE_VERSION);
      result.put("profiles", profiles);
      result.put("segmentsInstalled", segmentCount);
      result.put("segmentsDirectory", paths.segments.getAbsolutePath());
      result.put("ready", segmentCount > 0 && profiles.length() > 0);
      result.put("requiresOfflineSegments", segmentCount == 0);
      call.resolve(result);
    } catch (Exception error) {
      Logger.error("RastroX BRouter status failed", error);
      call.reject("No se pudo inspeccionar el motor de rutas local: " + error.getMessage());
    }
  }

  @PluginMethod
  public void calculateRoute(PluginCall call) {
    final Double startLat = call.getDouble("startLat");
    final Double startLon = call.getDouble("startLon");
    final Double endLat = call.getDouble("endLat");
    final Double endLon = call.getDouble("endLon");
    String requestedProfile = call.getString("profile");
    final String profile = requestedProfile == null || requestedProfile.trim().isEmpty()
      ? "trekking" : requestedProfile.trim().toLowerCase();

    if (!validCoordinate(startLat, -90, 90) || !validCoordinate(endLat, -90, 90) ||
        !validCoordinate(startLon, -180, 180) || !validCoordinate(endLon, -180, 180)) {
      call.reject("Las coordenadas de inicio y fin deben ser números válidos dentro del rango geográfico.");
      return;
    }
    if (!PROFILE_ALLOWLIST.contains(profile)) {
      call.reject("Perfil no habilitado en RastroX: " + profile);
      return;
    }

    Integer requestedTimeout = call.getInt("timeoutSeconds");
    final int timeoutSeconds = requestedTimeout == null ? 45 : Math.max(5, Math.min(60, requestedTimeout));

    routingExecutor.execute(() -> {
      try {
        RouterPaths paths = ensureRouterPaths();
        File profileFile = new File(paths.profiles, profile + ".brf");
        if (!profileFile.isFile()) {
          throw new IOException("No está instalado el perfil local " + profile + ".");
        }
        File[] segmentFiles = paths.segments.listFiles((dir, name) -> name.toLowerCase().endsWith(".rd5"));
        if (segmentFiles == null || segmentFiles.length == 0) {
          throw new IOException("Faltan los segmentos offline .rd5. Importá un paquete regional de BRouter antes de calcular rutas.");
        }

        RoutingParamCollector collector = new RoutingParamCollector();
        List<OsmNodeNamed> waypoints = collector.readPositions(
          new double[] {startLon, endLon},
          new double[] {startLat, endLat}
        );
        if (waypoints.size() != 2) throw new IllegalArgumentException("BRouter requiere dos puntos de ruta válidos.");

        RoutingContext context = new RoutingContext();
        context.localFunction = profileFile.getAbsolutePath();
        Map<String, String> parameters = new HashMap<>();
        parameters.put("format", "json");
        parameters.put("alternativeidx", "0");
        parameters.put("exportWaypoints", "1");
        collector.setParams(context, waypoints, parameters);
        // Keep the absolute, app-private profile path. Never let caller input
        // select a path or a remote profile.
        context.localFunction = profileFile.getAbsolutePath();

        RoutingEngine engine = new RoutingEngine(null, null, paths.segments, waypoints, context);
        engine.quite = true;
        engine.doRun(timeoutSeconds * 1000L);

        String engineError = engine.getErrorMessage();
        if (engineError != null && !engineError.trim().isEmpty()) {
          throw new IOException(engineError);
        }
        OsmTrack track = engine.getFoundTrack();
        if (track == null || track.nodes == null || track.nodes.size() < 2) {
          throw new IOException("BRouter no encontró un recorrido con los datos offline instalados.");
        }

        String geoJson = new FormatJson(context).format(track);
        JSObject result = new JSObject();
        result.put("geojson", geoJson);
        result.put("profile", profile);
        result.put("engineVersion", ENGINE_VERSION);
        result.put("distanceMeters", engine.getDistance());
        result.put("ascentMeters", engine.getAscend());
        result.put("plainAscentMeters", engine.getPlainAscend());
        result.put("formattedTime", engine.getTime());
        result.put("linksProcessed", engine.getLinksProcessed());
        result.put("segmentsUsed", segmentFiles.length);
        call.resolve(result);
      } catch (Exception error) {
        Logger.error("RastroX offline route calculation failed", error);
        call.reject("No se pudo calcular la ruta offline: " + error.getMessage());
      }
    });
  }

  private boolean validCoordinate(Double value, double min, double max) {
    return value != null && !value.isNaN() && !value.isInfinite() && value >= min && value <= max;
  }

  private RouterPaths ensureRouterPaths() throws IOException {
    File root = new File(getContext().getFilesDir(), "rastrox/brouter");
    File profiles = new File(root, "profiles2");
    File segments = new File(root, "segments4");
    if (!profiles.exists() && !profiles.mkdirs()) throw new IOException("No se pudo crear el directorio de perfiles.");
    if (!segments.exists() && !segments.mkdirs()) throw new IOException("No se pudo crear el directorio de segmentos.");

    installBundledProfiles(profiles);
    return new RouterPaths(root, profiles, segments);
  }

  private void installBundledProfiles(File targetDirectory) throws IOException {
    AssetManager assets = getContext().getAssets();
    String markerAsset = PROFILE_ASSET_DIR + "/version.txt";
    String bundledVersion;
    try (InputStream input = assets.open(markerAsset);
         BufferedReader reader = new BufferedReader(new InputStreamReader(input, StandardCharsets.UTF_8))) {
      bundledVersion = reader.readLine();
    }
    if (bundledVersion == null || bundledVersion.trim().isEmpty()) {
      throw new IOException("Falta la versión de perfiles BRouter incluida en la aplicación.");
    }

    File marker = new File(targetDirectory, ".rastrox-profile-version");
    String installedVersion = marker.isFile() ? readText(marker) : "";
    File lookupTable = new File(targetDirectory, "lookups.dat");
    if (bundledVersion.trim().equals(installedVersion.trim()) && lookupTable.isFile()) return;

    File[] existing = targetDirectory.listFiles();
    if (existing != null) {
      for (File file : existing) {
        String name = file.getName();
        if (file.isFile() && (name.endsWith(".brf") || "lookups.dat".equals(name) ||
            ".rastrox-profile-version".equals(name))) {
          if (!file.delete()) throw new IOException("No se pudo actualizar el archivo de perfil " + name + ".");
        }
      }
    }

    String[] bundledFiles = assets.list(PROFILE_ASSET_DIR);
    if (bundledFiles == null) throw new IOException("No se encontraron perfiles BRouter en el APK.");
    int copiedProfiles = 0;
    for (String name : bundledFiles) {
      if (!name.endsWith(".brf") && !"lookups.dat".equals(name)) continue;
      copyAsset(assets, PROFILE_ASSET_DIR + "/" + name, new File(targetDirectory, name));
      if (name.endsWith(".brf")) copiedProfiles++;
    }
    if (copiedProfiles == 0 || !lookupTable.isFile()) {
      throw new IOException("El paquete de perfiles BRouter está incompleto.");
    }
    writeText(marker, bundledVersion.trim());
  }

  private void copyAsset(AssetManager assets, String source, File target) throws IOException {
    try (InputStream input = assets.open(source);
         FileOutputStream output = new FileOutputStream(target)) {
      byte[] buffer = new byte[16 * 1024];
      int read;
      while ((read = input.read(buffer)) != -1) output.write(buffer, 0, read);
      output.getFD().sync();
    }
  }

  private String readText(File file) throws IOException {
    byte[] bytes = new byte[(int) Math.min(file.length(), 4096)];
    try (FileInputStream input = new FileInputStream(file)) {
      int offset = 0;
      while (offset < bytes.length) {
        int read = input.read(bytes, offset, bytes.length - offset);
        if (read < 0) break;
        offset += read;
      }
      return new String(bytes, 0, offset, StandardCharsets.UTF_8);
    }
  }

  private void writeText(File file, String value) throws IOException {
    try (FileOutputStream output = new FileOutputStream(file)) {
      output.write(value.getBytes(StandardCharsets.UTF_8));
      output.getFD().sync();
    }
  }

}
