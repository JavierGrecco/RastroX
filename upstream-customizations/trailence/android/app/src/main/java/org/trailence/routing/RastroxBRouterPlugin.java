package org.trailence.routing;

import android.app.Activity;
import android.content.Intent;
import android.content.res.AssetManager;
import android.net.Uri;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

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
      File regionsDirectory = new File(paths.root, "regions");
      File[] regionFiles = regionsDirectory.listFiles((dir, name) -> name.endsWith(".json"));
      JSArray regions = new JSArray();
      if (regionFiles != null) {
        for (File regionFile : regionFiles) regions.put(regionFile.getName().substring(0, regionFile.getName().length() - 5));
      }
      result.put("regions", regions);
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

  @PluginMethod
  public void importSegmentsPack(PluginCall call) {
    Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
    intent.addCategory(Intent.CATEGORY_OPENABLE);
    intent.setType("*/*");
    intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[] {"application/zip", "application/octet-stream"});
    startActivityForResult(call, intent, "importSegmentsPackCallback");
  }

  @ActivityCallback
  private void importSegmentsPackCallback(PluginCall call, ActivityResult result) {
    if (call == null) return;
    if (result == null || result.getResultCode() != Activity.RESULT_OK ||
        result.getData() == null || result.getData().getData() == null) {
      call.resolve(new JSObject().put("cancelled", true));
      return;
    }
    Uri uri = result.getData().getData();
    routingExecutor.execute(() -> {
      try {
        call.resolve(installSegmentsPack(uri));
      } catch (Exception error) {
        Logger.error("RastroX BRouter segment pack import failed", error);
        call.reject("No se pudo importar el paquete regional BRouter: " + error.getMessage());
      }
    });
  }

  private JSObject installSegmentsPack(Uri uri) throws Exception {
    RouterPaths paths = ensureRouterPaths();
    File stagingRoot = new File(paths.root, "staging-" + UUID.randomUUID().toString());
    File stagedSegments = new File(stagingRoot, "segments4");
    File backupDirectory = new File(stagingRoot, "backup");
    if (!stagedSegments.mkdirs() || !backupDirectory.mkdirs()) {
      throw new IOException("No se pudo crear el área temporal para validar el paquete.");
    }

    Map<String, JSONObject> expected = new HashMap<>();
    JSONObject manifest = null;
    long totalExpectedBytes = 0L;
    long totalInstalledBytes = 0L;
    Set<String> received = new HashSet<>();
    Map<File, File> backups = new HashMap<>();
    List<File> installed = new java.util.ArrayList<>();
    File regionManifestTarget = null;
    File regionManifestBackup = null;

    InputStream raw = getContext().getContentResolver().openInputStream(uri);
    if (raw == null) throw new IOException("No se pudo abrir el archivo seleccionado.");
    try (InputStream input = raw; ZipInputStream zip = new ZipInputStream(input)) {
      ZipEntry first = zip.getNextEntry();
      if (first == null || !"rastrox-brouter-pack.json".equals(first.getName())) {
        throw new IOException("El primer archivo del ZIP debe ser rastrox-brouter-pack.json.");
      }
      byte[] manifestBytes = readZipEntryLimited(zip, 1024 * 1024);
      zip.closeEntry();
      manifest = new JSONObject(new String(manifestBytes, StandardCharsets.UTF_8));
      validateSegmentsManifest(manifest, expected);

      for (JSONObject descriptor : expected.values()) {
        totalExpectedBytes += descriptor.getLong("sizeBytes");
      }
      if (totalExpectedBytes > 1024L * 1024L * 1024L) {
        throw new IOException("El paquete supera el límite regional de 1 GiB.");
      }

      ZipEntry entry;
      while ((entry = zip.getNextEntry()) != null) {
        if (entry.isDirectory()) {
          if (!"segments4/".equals(entry.getName())) {
            throw new IOException("El ZIP contiene una carpeta no permitida: " + entry.getName());
          }
          zip.closeEntry();
          continue;
        }
        if (!entry.getName().startsWith("segments4/") || entry.getName().contains("..") ||
            entry.getName().indexOf('\\') >= 0) {
          throw new IOException("Ruta no permitida dentro del paquete: " + entry.getName());
        }
        String fileName = entry.getName().substring("segments4/".length());
        JSONObject descriptor = expected.get(fileName);
        if (descriptor == null || received.contains(fileName) ||
            !entry.getName().equals("segments4/" + fileName)) {
          throw new IOException("Segmento inesperado o duplicado: " + entry.getName());
        }

        long expectedSize = descriptor.getLong("sizeBytes");
        if (expectedSize <= 0 || expectedSize > 256L * 1024L * 1024L) {
          throw new IOException("Tamaño de segmento fuera de rango: " + fileName);
        }
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        File stagedFile = new File(stagedSegments, fileName);
        long bytesWritten = 0L;
        try (FileOutputStream output = new FileOutputStream(stagedFile)) {
          byte[] buffer = new byte[64 * 1024];
          int read;
          while ((read = zip.read(buffer)) != -1) {
            bytesWritten += read;
            totalInstalledBytes += read;
            if (bytesWritten > expectedSize || totalInstalledBytes > totalExpectedBytes) {
              throw new IOException("El contenido del segmento supera el tamaño declarado: " + fileName);
            }
            digest.update(buffer, 0, read);
            output.write(buffer, 0, read);
          }
          output.getFD().sync();
        }
        if (bytesWritten != expectedSize) {
          throw new IOException("El tamaño real no coincide con el manifiesto para " + fileName);
        }
        String actualHash = toHex(digest.digest());
        if (!actualHash.equalsIgnoreCase(descriptor.getString("sha256"))) {
          throw new IOException("Checksum SHA-256 incorrecto para " + fileName);
        }
        received.add(fileName);
        zip.closeEntry();
      }
    } catch (Exception error) {
      deleteRecursively(stagingRoot);
      throw error;
    }

    if (manifest == null || received.size() != expected.size()) {
      deleteRecursively(stagingRoot);
      throw new IOException("El paquete está incompleto: faltan segmentos declarados en el manifiesto.");
    }

    JSONObject region = manifest.getJSONObject("region");
    String regionId = region.getString("id");
    File regionsDirectory = new File(paths.root, "regions");
    if (!regionsDirectory.exists() && !regionsDirectory.mkdirs()) {
      deleteRecursively(stagingRoot);
      throw new IOException("No se pudo crear el directorio de metadatos regionales.");
    }
    regionManifestTarget = new File(regionsDirectory, regionId + ".json");
    File stagedManifest = new File(stagingRoot, "region.json");
    writeText(stagedManifest, manifest.toString(2));

    try {
      File[] stagedFiles = stagedSegments.listFiles();
      if (stagedFiles == null || stagedFiles.length != expected.size()) {
        throw new IOException("No se validaron todos los segmentos antes de instalarlos.");
      }
      for (File stagedFile : stagedFiles) {
        File destination = new File(paths.segments, stagedFile.getName());
        if (destination.exists()) {
          File backup = new File(backupDirectory, destination.getName());
          if (!destination.renameTo(backup)) throw new IOException("No se pudo respaldar el segmento existente " + destination.getName());
          backups.put(destination, backup);
        }
        if (!stagedFile.renameTo(destination)) throw new IOException("No se pudo activar el segmento " + stagedFile.getName());
        installed.add(destination);
      }

      if (regionManifestTarget.exists()) {
        regionManifestBackup = new File(backupDirectory, "region-" + regionId + ".json");
        if (!regionManifestTarget.renameTo(regionManifestBackup)) {
          throw new IOException("No se pudo respaldar el manifiesto regional anterior.");
        }
      }
      if (!stagedManifest.renameTo(regionManifestTarget)) {
        throw new IOException("No se pudo guardar el manifiesto regional.");
      }
    } catch (Exception error) {
      for (File file : installed) file.delete();
      for (Map.Entry<File, File> backup : backups.entrySet()) backup.getValue().renameTo(backup.getKey());
      if (regionManifestBackup != null && regionManifestBackup.exists()) {
        regionManifestBackup.renameTo(regionManifestTarget);
      }
      deleteRecursively(stagingRoot);
      throw error;
    }

    String attribution = manifest.getJSONObject("source").getString("attribution");
    JSObject result = new JSObject();
    result.put("cancelled", false);
    result.put("regionId", regionId);
    result.put("regionName", region.optString("name", regionId));
    result.put("segmentsImported", received.size());
    result.put("bytesImported", totalInstalledBytes);
    result.put("attribution", attribution);
    deleteRecursively(stagingRoot);
    return result;
  }

  private void validateSegmentsManifest(JSONObject manifest, Map<String, JSONObject> expected) throws Exception {
    if (!"rastrox-brouter-segment-pack".equals(manifest.optString("format")) ||
        manifest.optInt("version", -1) != 1) {
      throw new IOException("Formato o versión de paquete BRouter no compatibles.");
    }
    if (!ENGINE_VERSION.equals(manifest.optString("engineVersion"))) {
      throw new IOException("La versión del paquete no coincide con el motor BRouter instalado.");
    }

    JSONObject region = manifest.getJSONObject("region");
    String regionId = region.getString("id");
    if (!regionId.matches("[a-z0-9][a-z0-9_-]{0,63}")) {
      throw new IOException("Identificador regional inválido.");
    }
    JSONObject bounds = region.getJSONObject("bounds");
    double west = bounds.getDouble("west");
    double east = bounds.getDouble("east");
    double south = bounds.getDouble("south");
    double north = bounds.getDouble("north");
    if (!Double.isFinite(west) || !Double.isFinite(east) || !Double.isFinite(south) ||
        !Double.isFinite(north) || west < -180 || east > 180 || south < -90 || north > 90 ||
        west >= east || south >= north) {
      throw new IOException("Los límites geográficos del manifiesto son inválidos.");
    }

    JSONObject source = manifest.getJSONObject("source");
    if (!"ODbL-1.0".equals(source.optString("license")) ||
        !source.optString("attribution").toLowerCase(Locale.ROOT).contains("openstreetmap contributors") ||
        source.optString("url").trim().isEmpty() || source.optString("dataDate").trim().isEmpty()) {
      throw new IOException("El manifiesto debe incluir origen, fecha, licencia ODbL-1.0 y atribución de OpenStreetMap.");
    }

    JSONArray segments = manifest.getJSONArray("segments");
    if (segments.length() < 1 || segments.length() > 32) {
      throw new IOException("El paquete debe contener entre 1 y 32 segmentos regionales.");
    }
    long totalBytes = 0L;
    for (int i = 0; i < segments.length(); i++) {
      JSONObject descriptor = segments.getJSONObject(i);
      String name = descriptor.getString("file");
      long size = descriptor.getLong("sizeBytes");
      String hash = descriptor.getString("sha256").toLowerCase(Locale.ROOT);
      if (!name.matches("[EW][0-9]{1,3}_[NS][0-9]{1,2}\\.rd5") ||
          size <= 0 || size > 256L * 1024L * 1024L || !hash.matches("[a-f0-9]{64}")) {
        throw new IOException("Descriptor de segmento inválido: " + name);
      }
      if (expected.containsKey(name)) throw new IOException("Segmento duplicado en el manifiesto: " + name);
      expected.put(name, descriptor);
      totalBytes += size;
      if (totalBytes > 1024L * 1024L * 1024L) throw new IOException("El paquete supera 1 GiB.");
    }
  }

  private byte[] readZipEntryLimited(InputStream input, int limit) throws IOException {
    java.io.ByteArrayOutputStream output = new java.io.ByteArrayOutputStream();
    byte[] buffer = new byte[8192];
    int read;
    while ((read = input.read(buffer)) != -1) {
      if (output.size() + read > limit) throw new IOException("El manifiesto del ZIP supera 1 MiB.");
      output.write(buffer, 0, read);
    }
    return output.toByteArray();
  }

  private String toHex(byte[] bytes) {
    StringBuilder value = new StringBuilder(bytes.length * 2);
    for (byte item : bytes) value.append(String.format(Locale.ROOT, "%02x", item & 0xff));
    return value.toString();
  }

  private void deleteRecursively(File file) {
    if (file == null || !file.exists()) return;
    File[] children = file.listFiles();
    if (children != null) for (File child : children) deleteRecursively(child);
    file.delete();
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
