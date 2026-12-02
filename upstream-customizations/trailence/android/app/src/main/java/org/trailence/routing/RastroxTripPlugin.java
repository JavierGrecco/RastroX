package org.trailence.routing;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import org.json.JSONObject;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Explicit, user-triggered online connector for trip planning.
 *
 * API credentials are encrypted with an Android Keystore AES-GCM key and are
 * never returned to JavaScript. Only a small allowlist of provider endpoints
 * can be reached; general app networking remains blocked by the local-only
 * fetch/Angular/Capacitor guards.
 */
@CapacitorPlugin(name = "RastroxTrip")
public class RastroxTripPlugin extends Plugin {

  private static final String KEY_ALIAS = "rastrox.trip.credentials.aes";
  private static final String PREFS = "rastrox_trip_credentials";
  private static final int MAX_REQUEST_BYTES = 2 * 1024 * 1024;
  private static final int MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
  private final ExecutorService requests = Executors.newFixedThreadPool(2);

  @PluginMethod
  public void saveCredentials(PluginCall call) {
    try {
      String[] names = {"geminiApiKey", "groqApiKey", "openRouterApiKey", "cerebrasApiKey",
        "deepSeekApiKey", "openAiApiKey", "tavilyApiKey", "openRouteServiceApiKey"};
      String[] providers = {"gemini", "groq", "openrouter", "cerebras", "deepseek", "openai", "tavily", "ors"};
      for (int i = 0; i < names.length; i++) {
        String value = call.getString(names[i]);
        if (value != null) saveSecret(providers[i], value);
      }
      call.resolve(new JSObject().put("saved", true));
    } catch (Exception e) {
      call.reject("No se pudieron guardar las credenciales en el almacén seguro.", e);
    }
  }

  @PluginMethod
  public void getCredentialStatus(PluginCall call) {
    SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    JSObject result = new JSObject();
    result.put("geminiConfigured", hasSecret(prefs, "gemini"));
    result.put("groqConfigured", hasSecret(prefs, "groq"));
    result.put("openRouterConfigured", hasSecret(prefs, "openrouter"));
    result.put("cerebrasConfigured", hasSecret(prefs, "cerebras"));
    result.put("deepSeekConfigured", hasSecret(prefs, "deepseek"));
    result.put("openAiConfigured", hasSecret(prefs, "openai"));
    result.put("tavilyConfigured", hasSecret(prefs, "tavily"));
    result.put("openRouteServiceConfigured", hasSecret(prefs, "ors"));
    result.put("secureStoreAvailable", true);
    call.resolve(result);
  }

  @PluginMethod
  public void clearCredentials(PluginCall call) {
    SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    prefs.edit().remove("gemini").remove("groq").remove("openrouter").remove("cerebras")
      .remove("deepseek").remove("openai").remove("tavily").remove("ors").apply();
    call.resolve(new JSObject().put("cleared", true));
  }

  @PluginMethod
  public void request(PluginCall call) {
    final String provider = call.getString("provider", "");
    final String path = call.getString("path", "");
    final String method = call.getString("method", "GET").toUpperCase();
    final String body = call.getString("body", "");

    try {
      validateRequest(provider, path, method, body);
    } catch (Exception e) {
      call.reject(e.getMessage());
      return;
    }

    requests.execute(() -> {
      HttpURLConnection connection = null;
      try {
        String token = (provider.equals("overpass") || provider.equals("overpass-alt") || provider.equals("osrm") || provider.equals("photon"))
          ? null : readSecret(provider);
        if (!provider.equals("overpass") && !provider.equals("overpass-alt") && !provider.equals("osrm") && !provider.equals("photon") &&
            (token == null || token.isEmpty())) {
          throw new IllegalStateException("Falta configurar la credencial de " + provider + ".");
        }

        String base;
        if (provider.equals("openai")) base = "https://api.openai.com";
        else if (provider.equals("deepseek")) base = "https://api.deepseek.com";
        else if (provider.equals("gemini")) base = "https://generativelanguage.googleapis.com";
        else if (provider.equals("groq")) base = "https://api.groq.com";
        else if (provider.equals("openrouter")) base = "https://openrouter.ai";
        else if (provider.equals("cerebras")) base = "https://api.cerebras.ai";
        else if (provider.equals("tavily")) base = "https://api.tavily.com";
        else if (provider.equals("ors")) base = "https://api.heigit.org";
        else if (provider.equals("osrm")) base = "https://router.project-osrm.org";
        else if (provider.equals("photon")) base = "https://photon.komoot.io";
        else if (provider.equals("overpass-alt")) base = "https://overpass.private.coffee";
        else base = "https://overpass-api.de";

        connection = (HttpURLConnection) new URL(base + path).openConnection();
        connection.setRequestMethod(method);
        connection.setConnectTimeout(20000);
        connection.setReadTimeout(90000);
        connection.setUseCaches(false);
        connection.setInstanceFollowRedirects(false); // Prevent redirects to hosts outside the provider allowlist.
        connection.setRequestProperty("Accept", "application/json");
        connection.setRequestProperty("User-Agent", "RastroX-Android/1.0 (personal trip planner)");

        if (provider.equals("openai") || provider.equals("deepseek") || provider.equals("groq") ||
            provider.equals("openrouter") || provider.equals("cerebras")) {
          connection.setRequestProperty("Authorization", "Bearer " + token);
          connection.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
        } else if (provider.equals("gemini")) {
          connection.setRequestProperty("x-goog-api-key", token);
          connection.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
        } else if (provider.equals("ors")) {
          connection.setRequestProperty("Authorization", token);
          connection.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
        } else if (provider.equals("tavily")) {
          connection.setRequestProperty("Content-Type", "application/json; charset=UTF-8");
        } else if (provider.equals("overpass") || provider.equals("overpass-alt")) {
          connection.setRequestProperty("Content-Type", "application/x-www-form-urlencoded; charset=UTF-8");
        }

        if (provider.equals("openrouter")) {
          connection.setRequestProperty("HTTP-Referer", "https://github.com/JavierGrecco/RastroX");
          connection.setRequestProperty("X-Title", "RastroX Personal Travel Planner");
        }

        if (method.equals("POST")) {
          String outgoingBody = body;
          if (provider.equals("tavily")) {
            JSONObject searchBody = new JSONObject(body);
            searchBody.put("api_key", token);
            outgoingBody = searchBody.toString();
          }
          byte[] payload = outgoingBody.getBytes(StandardCharsets.UTF_8);
          connection.setDoOutput(true);
          connection.setFixedLengthStreamingMode(payload.length);
          try (OutputStream output = connection.getOutputStream()) {
            output.write(payload);
          }
        }

        int status = connection.getResponseCode();
        InputStream responseStream = status >= 200 && status < 400
          ? connection.getInputStream() : connection.getErrorStream();
        String responseBody = responseStream == null ? "" : readBounded(responseStream);
        JSObject result = new JSObject();
        result.put("status", status);
        result.put("body", responseBody);
        result.put("contentType", connection.getContentType() == null ? "" : connection.getContentType());
        call.resolve(result);
      } catch (Exception e) {
        call.reject("Falló la consulta online de viajes: " + e.getMessage(), e);
      } finally {
        if (connection != null) connection.disconnect();
      }
    });
  }

  private void validateRequest(String provider, String path, String method, String body) {
    if (!provider.equals("gemini") && !provider.equals("groq") && !provider.equals("openrouter") &&
        !provider.equals("cerebras") && !provider.equals("deepseek") && !provider.equals("openai") && !provider.equals("tavily") &&
        !provider.equals("ors") && !provider.equals("osrm") && !provider.equals("photon") &&
        !provider.equals("overpass") && !provider.equals("overpass-alt")) {
      throw new IllegalArgumentException("Proveedor no permitido.");
    }
    if (path == null || !path.startsWith("/") || path.startsWith("//") ||
        path.contains("..") || path.contains("\\") || path.contains("\r") || path.contains("\n")) {
      throw new IllegalArgumentException("Ruta de API no válida.");
    }
    if (!method.equals("GET") && !method.equals("POST")) {
      throw new IllegalArgumentException("Método HTTP no permitido.");
    }
    if (body == null || body.getBytes(StandardCharsets.UTF_8).length > MAX_REQUEST_BYTES) {
      throw new IllegalArgumentException("La consulta supera el límite permitido.");
    }

    if (provider.equals("deepseek") && (!method.equals("POST") || !path.equals("/chat/completions"))) {
      throw new IllegalArgumentException("Solo se permite DeepSeek Chat Completions.");
    }
    if (provider.equals("openai") && (!method.equals("POST") || !path.equals("/v1/chat/completions"))) {
      throw new IllegalArgumentException("Solo se permite OpenAI Chat Completions.");
    }
    if ((provider.equals("gemini") && (!method.equals("POST") || !path.equals("/v1beta/openai/chat/completions"))) ||
        (provider.equals("groq") && (!method.equals("POST") || !path.equals("/openai/v1/chat/completions"))) ||
        (provider.equals("openrouter") && (!method.equals("POST") || !path.equals("/api/v1/chat/completions"))) ||
        (provider.equals("cerebras") && (!method.equals("POST") || !path.equals("/v1/chat/completions")))) {
      throw new IllegalArgumentException("Solo se permiten los endpoints de chat autorizados del proveedor.");
    }
    if (provider.equals("tavily") && (!method.equals("POST") || !path.equals("/search"))) {
      throw new IllegalArgumentException("Solo se permite Tavily Search.");
    }
    if (provider.equals("ors")) {
      boolean geocode = method.equals("GET") && path.startsWith("/pelias/v1/search?");
      boolean directions = method.equals("POST") &&
        path.matches("/openrouteservice/v2/directions/(driving-car|driving-hgv|cycling-regular|cycling-road|cycling-mountain|cycling-electric|foot-walking|foot-hiking)/geojson");
      if (!geocode && !directions) {
        throw new IllegalArgumentException("Solo se permiten geocodificación y rutas de OpenRouteService.");
      }
    }
    if (provider.equals("osrm") && (!method.equals("GET") ||
        !path.matches("/route/v1/driving/[0-9.,;%-]+([?][A-Za-z0-9_=&,.-]+)?"))) {
      throw new IllegalArgumentException("Solo se permite el servicio de rutas de conducción OSRM.");
    }
    if (provider.equals("photon") && (!method.equals("GET") || !path.startsWith("/api/?q="))) {
      throw new IllegalArgumentException("Solo se permite la geocodificación Photon.");
    }
    if ((provider.equals("overpass") || provider.equals("overpass-alt")) &&
        (!method.equals("POST") || !path.equals("/api/interpreter"))) {
      throw new IllegalArgumentException("Solo se permite Overpass Interpreter.");
    }
  }

  private boolean hasSecret(SharedPreferences prefs, String provider) {
    String value = prefs.getString(provider, null);
    return value != null && !value.isEmpty();
  }

  private void saveSecret(String provider, String value) throws Exception {
    SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    if (value.trim().isEmpty()) {
      prefs.edit().remove(provider).apply();
      return;
    }
    if (value.length() > 4096) throw new IllegalArgumentException("La credencial es demasiado larga.");
    Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
    cipher.init(Cipher.ENCRYPT_MODE, getOrCreateSecretKey());
    byte[] encrypted = cipher.doFinal(value.trim().getBytes(StandardCharsets.UTF_8));
    String packed = Base64.encodeToString(cipher.getIV(), Base64.NO_WRAP) + "." +
      Base64.encodeToString(encrypted, Base64.NO_WRAP);
    prefs.edit().putString(provider, packed).apply();
  }

  private String readSecret(String provider) throws Exception {
    SharedPreferences prefs = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    String packed = prefs.getString(provider, null);
    if (packed == null || packed.isEmpty()) return null;
    String[] values = packed.split("\\.", 2);
    if (values.length != 2) throw new IllegalStateException("Credencial local dañada.");
    byte[] iv = Base64.decode(values[0], Base64.NO_WRAP);
    byte[] encrypted = Base64.decode(values[1], Base64.NO_WRAP);
    Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
    cipher.init(Cipher.DECRYPT_MODE, getOrCreateSecretKey(), new GCMParameterSpec(128, iv));
    return new String(cipher.doFinal(encrypted), StandardCharsets.UTF_8);
  }

  private SecretKey getOrCreateSecretKey() throws Exception {
    KeyStore keyStore = KeyStore.getInstance("AndroidKeyStore");
    keyStore.load(null);
    if (keyStore.containsAlias(KEY_ALIAS)) {
      return (SecretKey) keyStore.getKey(KEY_ALIAS, null);
    }
    KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
    KeyGenParameterSpec spec = new KeyGenParameterSpec.Builder(
      KEY_ALIAS,
      KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT
    )
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .setRandomizedEncryptionRequired(true)
      .build();
    generator.init(spec);
    return generator.generateKey();
  }

  private String readBounded(InputStream input) throws Exception {
    try (InputStream stream = input; ByteArrayOutputStream output = new ByteArrayOutputStream()) {
      byte[] buffer = new byte[8192];
      int total = 0;
      int read;
      while ((read = stream.read(buffer)) != -1) {
        total += read;
        if (total > MAX_RESPONSE_BYTES) throw new IllegalStateException("La respuesta del proveedor es demasiado grande.");
        output.write(buffer, 0, read);
      }
      return output.toString("UTF-8");
    }
  }
}
