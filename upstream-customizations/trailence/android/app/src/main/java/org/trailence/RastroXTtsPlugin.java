package org.trailence;

import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import android.content.Context;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.k2fsa.sherpa.onnx.GeneratedAudio;
import com.k2fsa.sherpa.onnx.OfflineTts;
import com.k2fsa.sherpa.onnx.OfflineTtsConfig;
import com.k2fsa.sherpa.onnx.OfflineTtsModelConfig;
import com.k2fsa.sherpa.onnx.OfflineTtsVitsModelConfig;

import org.apache.commons.compress.archivers.tar.TarArchiveEntry;
import org.apache.commons.compress.archivers.tar.TarArchiveInputStream;
import org.apache.commons.compress.compressors.bzip2.BZip2CompressorInputStream;
import org.json.JSONObject;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Iterator;
import java.util.Locale;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "RastroXTts")
public class RastroXTtsPlugin extends Plugin {
    private static final String PREFS = "rastrox_tts";
    private static final String SELECTED_VOICE = "selected_voice";
    private static final String SELECTED_SPEED = "speed";
    private static final String ANDROID_VOICE_PREFIX = "android:";
    private static final ExecutorService NAVIGATION_SPEECH_WORKER = Executors.newSingleThreadExecutor();
    private static final AtomicLong NAVIGATION_SPEECH_GENERATION = new AtomicLong();
    private static volatile AudioTrack navigationAudioTrack;
    private static final int MAX_ARCHIVE_BYTES = 85 * 1024 * 1024;
    private static final long MAX_UNPACKED_BYTES = 650L * 1024L * 1024L;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private volatile AudioTrack audioTrack;
    private volatile TextToSpeech activeAndroidTts;
    private volatile PluginCall activeAndroidCall;
    private final AtomicLong androidSpeechGeneration = new AtomicLong();

    @Override
    protected void handleOnDestroy() {
        speechGeneration.incrementAndGet();
        stopPlayback();
        stopAndroidPlayback();
        worker.shutdownNow();
        super.handleOnDestroy();
    }
    private final java.util.concurrent.atomic.AtomicLong speechGeneration = new java.util.concurrent.atomic.AtomicLong();

    private static final Voice[] VOICES = new Voice[] {
        new Voice("daniela-ar", "Daniela", "Argentina", "es-AR", "female", true,
            "Alta", "MIT",
            "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-es_AR-daniela-high-int8.tar.bz2",
            "7218f0a119e4c16533ac187f71ab3019f2092f1594e43fef8392ae1f5b64abab", false, false, "rhasspy"),
        new Voice("laura-mx", "Laura", "México", "es-419", "female", true,
            "Alta", "CC BY-NC 4.0 · HirCoir · solo uso no comercial",
            "https://huggingface.co/HirCoir/Piper-TTS-Laura/resolve/c0926e46c65546c8ed21872194ef818ac3454322/es_MX-laura-high.onnx",
            "c1415da8e5409734e9be7623d34914461674eb1efc83873d5e6332cb61ed1068", true, true, "HirCoir"),
        new Voice("ald-mx", "Ald", "México", "es-MX", "male", true,
            "Media", "MIT",
            "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-es_MX-ald-medium-int8.tar.bz2",
            "447e82d080719409db08e54a4b6eec2e4b6ba850b98dcaf09d3fc67bf30ff692", false, false, "rhasspy"),
        new Voice("alejo-co", "Alejo", "Colombia", "es-CO", "male", true,
            "Experimental (x_high) · 114 MB", "CC BY-SA 4.0 · atribución y compartir igual",
            "https://huggingface.co/datasets/igortamara/slr-co-male-training-piper/resolve/bf81351f9c32b00fbbfdf1fd55f8c39f77f462b9/model.onnx",
            "96775f6e18475eb39e3a372040748e5b6c2740bbefe7b0dc2a280b79bc85ebc2", false, true, "igortamara · OpenSLR 72"),
        new Voice("claude-mx", "Claude", "México", "es-MX", "unknown", false,
            "Alta", "MIT",
            "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-es_MX-claude-high-int8.tar.bz2",
            "0f9fc9c07d2e17bdc0f5f33a657addae92085da85704cb86a861e59d32f3bbfa", false, false, "speaches-ai")
    };

    @PluginMethod
    public void getVoices(PluginCall call) {
        JSArray list = new JSArray();
        for (Voice voice : VOICES) {
            JSObject item = new JSObject();
            item.put("id", voice.id);
            item.put("name", voice.name);
            item.put("region", voice.region);
            item.put("locale", voice.locale);
            item.put("gender", voice.gender);
            item.put("genderVerified", voice.genderVerified);
            item.put("quality", voice.quality);
            item.put("license", voice.license);
            item.put("attribution", voice.attribution);
            item.put("nonCommercialOnly", voice.nonCommercialOnly);
            item.put("installed", getVoiceDirectory(voice).isDirectory());
            item.put("canInstall", !voice.requiresSharedEspeak || getSharedEspeakDirectory().isDirectory());
            item.put("source", "rastrox");
            item.put("requiresNetwork", false);
            item.put("engine", "sherpa-onnx-v1.13.8");
            list.put(item);
        }

        // Android voices are enumerated from the installed system TTS engine.
        // Keep every language and both offline/online voices selectable.
        final TextToSpeech[] holder = new TextToSpeech[1];
        holder[0] = new TextToSpeech(getContext(), status -> {
            try {
                if (status == TextToSpeech.SUCCESS && holder[0] != null) {
                    Set<android.speech.tts.Voice> available = holder[0].getVoices();
                    if (available != null) {
                        ArrayList<android.speech.tts.Voice> voices = new ArrayList<>(available);
                        Collections.sort(voices, (a, b) -> {
                            Locale al = a.getLocale();
                            Locale bl = b.getLocale();
                            int aSpanish = al != null && "es".equalsIgnoreCase(al.getLanguage()) ? 0 : 1;
                            int bSpanish = bl != null && "es".equalsIgnoreCase(bl.getLanguage()) ? 0 : 1;
                            if (aSpanish != bSpanish) return Integer.compare(aSpanish, bSpanish);
                            boolean aLatin = al != null && isLatinAmericanRegion(al.getCountry());
                            boolean bLatin = bl != null && isLatinAmericanRegion(bl.getCountry());
                            if (aLatin != bLatin) return aLatin ? -1 : 1;
                            if (a.isNetworkConnectionRequired() != b.isNetworkConnectionRequired()) {
                                return a.isNetworkConnectionRequired() ? 1 : -1;
                            }
                            return a.getName().compareToIgnoreCase(b.getName());
                        });
                        String engineName = holder[0].getDefaultEngine();
                        String selectedId = getSelectedVoice();
                        if ((selectedId == null || selectedId.trim().isEmpty()) && !voices.isEmpty()) {
                            selectedId = ANDROID_VOICE_PREFIX + voices.get(0).getName();
                            getContext().getSharedPreferences(PREFS, 0).edit()
                                .putString(SELECTED_VOICE, selectedId).apply();
                        }
                        for (android.speech.tts.Voice systemVoice : voices) {
                            Locale locale = systemVoice.getLocale();
                            JSObject item = new JSObject();
                            item.put("id", ANDROID_VOICE_PREFIX + systemVoice.getName());
                            item.put("name", systemVoice.getName());
                            item.put("region", locale == null ? "Android" : locale.getDisplayName(new Locale("es", "AR")));
                            item.put("locale", locale == null ? "und" : locale.toLanguageTag());
                            item.put("gender", "unknown");
                            item.put("genderVerified", false);
                            item.put("quality", "Calidad " + systemVoice.getQuality() + " · latencia " + systemVoice.getLatency());
                            item.put("license", "Provista por Android");
                            item.put("attribution", engineName == null ? "Motor TTS del sistema" : engineName);
                            item.put("nonCommercialOnly", false);
                            item.put("installed", true);
                            item.put("canInstall", false);
                            item.put("source", "android");
                            item.put("requiresNetwork", systemVoice.isNetworkConnectionRequired());
                            item.put("engine", engineName == null ? "Android TTS" : engineName);
                            list.put(item);
                        }
                    }
                }
                String selectedVoice = ensureSelectedVoice(list);
                JSObject result = new JSObject();
                result.put("voices", list);
                result.put("selectedVoice", selectedVoice);
                result.put("engine", "sherpa-onnx-v1.13.8 + Android TextToSpeech");
                result.put("androidEngineAvailable", status == TextToSpeech.SUCCESS);
                call.resolve(result);
            } catch (Exception error) {
                call.reject("No se pudieron consultar las voces de Android: " + error.getMessage(), error);
            } finally {
                if (holder[0] != null) holder[0].shutdown();
            }
        });
    }

    private String ensureSelectedVoice(JSArray voices) {
        String selected = getSelectedVoice();
        boolean available = false;
        if (selected != null && !selected.isEmpty()) {
            for (int i = 0; i < voices.length(); i++) {
                JSONObject voice = voices.optJSONObject(i);
                if (voice != null && selected.equals(voice.optString("id")) &&
                    voice.optBoolean("installed", false)) {
                    available = true;
                    break;
                }
            }
        }
        if (available) return selected;

        String firstSpanishAndroid = null;
        String firstInstalledRastrox = null;
        for (int i = 0; i < voices.length(); i++) {
            JSONObject voice = voices.optJSONObject(i);
            if (voice == null) continue;
            String id = voice.optString("id", "");
            String locale = voice.optString("locale", "");
            if ("android".equals(voice.optString("source"))) {
                boolean requiresNetwork = voice.optBoolean("requiresNetwork", true);
                if (firstSpanishAndroid == null &&
                    RastroxVoicePolicy.isOfflineLatinAmericanSpanish(locale, requiresNetwork)) {
                    firstSpanishAndroid = id;
                }
            } else if (voice.optBoolean("installed", false) && firstInstalledRastrox == null) {
                firstInstalledRastrox = id;
            }
        }
        // Never silently select an online, non-Spanish or Spain Spanish system
        // voice for a feature advertised as Latin-American offline navigation.
        selected = firstSpanishAndroid != null ? firstSpanishAndroid : firstInstalledRastrox;
        if (selected != null && !selected.isEmpty()) {
            getContext().getSharedPreferences(PREFS, 0).edit().putString(SELECTED_VOICE, selected).apply();
            return selected;
        }
        return "";
    }

    @PluginMethod
    public void downloadVoice(PluginCall call) {
        Voice voice = findVoice(call.getString("voiceId"));
        boolean acceptNonCommercial = Boolean.TRUE.equals(call.getBoolean("acceptNonCommercial", false));
        if (voice == null) {
            call.reject("Voz desconocida");
            return;
        }
        if (voice.nonCommercialOnly && !acceptNonCommercial) {
            call.reject("La licencia de Laura permite únicamente uso no comercial. Se requiere aceptación explícita.");
            return;
        }
        if (voice.requiresSharedEspeak && !getSharedEspeakDirectory().isDirectory()) {
            call.reject("Para instalar Laura o Alejo, descargá primero Daniela o Ald: incluyen el diccionario de pronunciación offline.");
            return;
        }
        worker.execute(() -> {
            try {
                if (voice.id.equals("laura-mx")) installLaura(voice);
                else if (voice.id.equals("alejo-co")) installAlejo(voice);
                else installArchiveVoice(voice);
                JSObject result = new JSObject();
                result.put("voiceId", voice.id);
                result.put("installed", true);
                call.resolve(result);
            } catch (Exception e) {
                call.reject("No se pudo descargar o validar la voz: " + e.getMessage(), e);
            }
        });
    }

    @PluginMethod
    public void deleteVoice(PluginCall call) {
        String requestedId = call.getString("voiceId");
        if (isAndroidVoiceId(requestedId)) {
            call.reject("Las voces de Android se administran desde los ajustes del motor TTS del dispositivo.");
            return;
        }
        Voice voice = findVoice(requestedId);
        if (voice == null) {
            call.reject("Voz desconocida");
            return;
        }
        if (voice.id.equals(getSelectedVoice())) {
            call.reject("Elegí otra voz antes de eliminar la voz seleccionada");
            return;
        }
        deleteRecursively(getVoiceDirectory(voice));
        call.resolve();
    }

    @PluginMethod
    public void selectVoice(PluginCall call) {
        String voiceId = call.getString("voiceId");
        if (isAndroidVoiceId(voiceId)) {
            String name = voiceId.substring(ANDROID_VOICE_PREFIX.length());
            if (name.trim().isEmpty()) {
                call.reject("La voz de Android no tiene un identificador válido");
                return;
            }
            getContext().getSharedPreferences(PREFS, 0).edit().putString(SELECTED_VOICE, voiceId).apply();
            JSObject result = new JSObject();
            result.put("voiceId", voiceId);
            result.put("source", "android");
            call.resolve(result);
            return;
        }
        Voice voice = findVoice(voiceId);
        if (voice == null || !getVoiceDirectory(voice).isDirectory()) {
            call.reject("La voz RastroX no está instalada");
            return;
        }
        getContext().getSharedPreferences(PREFS, 0).edit().putString(SELECTED_VOICE, voice.id).apply();
        JSObject result = new JSObject();
        result.put("voiceId", voice.id);
        result.put("source", "rastrox");
        call.resolve(result);
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text");
        String voiceId = call.getString("voiceId", getSelectedVoice());
        double speed = call.getDouble("speed", 1.0);
        if (text == null || text.trim().isEmpty() || text.length() > 1200) {
            call.reject("El texto debe contener entre 1 y 1200 caracteres");
            return;
        }
        if (speed < 0.75 || speed > 1.35) {
            call.reject("La velocidad debe estar entre 0.75 y 1.35");
            return;
        }
        if (isAndroidVoiceId(voiceId)) {
            stopPlayback();
            speakAndroid(call, text.trim(), voiceId, (float) speed);
            return;
        }
        stopAndroidPlayback();
        Voice voice = findVoice(voiceId);
        if (voice == null || !getVoiceDirectory(voice).isDirectory()) {
            call.reject("Descargá la voz seleccionada para usarla sin conexión");
            return;
        }
        long generation = speechGeneration.incrementAndGet();
        stopPlayback();
        worker.execute(() -> {
            OfflineTts engine = null;
            try {
                File root = getVoiceDirectory(voice);
                File modelFile = findFile(root, ".onnx");
                File tokensFile = findFile(root, "tokens.txt");
                File phonemeData = voice.requiresSharedEspeak
                    ? getSharedEspeakDirectory() : findDirectory(root, "espeak-ng-data");
                if (modelFile == null || tokensFile == null || phonemeData == null) {
                    throw new IllegalStateException("El paquete de voz está incompleto");
                }
                OfflineTtsVitsModelConfig vits = OfflineTtsVitsModelConfig.builder()
                    .setModel(modelFile.getAbsolutePath())
                    .setTokens(tokensFile.getAbsolutePath())
                    .setDataDir(phonemeData.getAbsolutePath())
                    .build();
                OfflineTtsModelConfig model = OfflineTtsModelConfig.builder()
                    .setVits(vits)
                    .setNumThreads(Math.max(1, Math.min(2, Runtime.getRuntime().availableProcessors())))
                    .setDebug(false)
                    .setProvider("cpu")
                    .build();
                engine = new OfflineTts(OfflineTtsConfig.builder().setModel(model).build());
                GeneratedAudio audio = engine.generate(text.trim(), 0, (float) speed);
                if (generation != speechGeneration.get()) {
                    JSObject cancelled = new JSObject();
                    cancelled.put("voiceId", voice.id);
                    cancelled.put("sampleRate", 0);
                    cancelled.put("sampleCount", 0);
                    cancelled.put("stopped", true);
                    call.resolve(cancelled);
                    return;
                }
                playAudio(audio, generation);
                JSObject result = new JSObject();
                result.put("voiceId", voice.id);
                result.put("sampleRate", audio.getSampleRate());
                result.put("sampleCount", audio.getSamples().length);
                call.resolve(result);
            } catch (Exception e) {
                if (generation != speechGeneration.get()) {
                    JSObject cancelled = new JSObject();
                    cancelled.put("voiceId", voice.id);
                    cancelled.put("sampleRate", 0);
                    cancelled.put("sampleCount", 0);
                    cancelled.put("stopped", true);
                    call.resolve(cancelled);
                    return;
                }
                call.reject("Falló la síntesis offline: " + e.getMessage(), e);
            } finally {
                if (engine != null) engine.release();
            }
        });
    }

    @PluginMethod
    public void setSpeed(PluginCall call) {
        double speed = call.getDouble("speed", 1.0);
        if (!Double.isFinite(speed) || speed < 0.75 || speed > 1.35) {
            call.reject("La velocidad debe estar entre 0.75 y 1.35");
            return;
        }
        getContext().getSharedPreferences(PREFS, 0).edit().putFloat(SELECTED_SPEED, (float) speed).apply();
        call.resolve(new JSObject().put("speed", speed));
    }

    private void speakAndroid(PluginCall call, String text, String voiceId, float speed) {
        stopAndroidPlayback();
        final long generation = androidSpeechGeneration.incrementAndGet();
        String voiceName = voiceId.substring(ANDROID_VOICE_PREFIX.length());
        final TextToSpeech[] holder = new TextToSpeech[1];
        activeAndroidCall = call;
        holder[0] = new TextToSpeech(getContext(), status -> {
            TextToSpeech engine = holder[0];
            if (generation != androidSpeechGeneration.get()) {
                if (engine != null) engine.shutdown();
                resolveAndroidStopped(call, voiceId, generation);
                return;
            }
            if (status != TextToSpeech.SUCCESS || engine == null) {
                finishAndroidCall(call, generation);
                if (engine != null) engine.shutdown();
                call.reject("No se pudo iniciar el motor TTS de Android.");
                return;
            }
            activeAndroidTts = engine;
            android.speech.tts.Voice selected = null;
            Set<android.speech.tts.Voice> available = engine.getVoices();
            if (available != null) {
                for (android.speech.tts.Voice candidate : available) {
                    if (voiceName.equals(candidate.getName())) {
                        selected = candidate;
                        break;
                    }
                }
            }
            if (selected == null) {
                finishAndroidPlayback(engine, call, generation);
                call.reject("La voz de Android ya no está disponible. Actualizá la lista de voces.");
                return;
            }
            if (engine.setVoice(selected) != TextToSpeech.SUCCESS) {
                finishAndroidPlayback(engine, call, generation);
                call.reject("Android no pudo activar la voz seleccionada.");
                return;
            }
            engine.setSpeechRate(speed);
            engine.setPitch(1.0f);
            String utteranceId = "rastrox-" + generation;
            engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) {}
                @Override public void onDone(String id) {
                    if (generation != androidSpeechGeneration.get()) return;
                    finishAndroidPlayback(engine, call, generation);
                    call.resolve(new JSObject().put("voiceId", voiceId).put("sampleRate", 0)
                        .put("sampleCount", 0).put("source", "android"));
                }
                @Override public void onError(String id) {
                    if (generation != androidSpeechGeneration.get()) return;
                    finishAndroidPlayback(engine, call, generation);
                    call.reject("El motor TTS de Android no pudo reproducir el texto.");
                }
                @Override public void onStop(String id, boolean interrupted) {
                    if (generation != androidSpeechGeneration.get()) return;
                    finishAndroidPlayback(engine, call, generation);
                    call.resolve(new JSObject().put("voiceId", voiceId).put("stopped", true));
                }
            });
            int result = engine.speak(text, TextToSpeech.QUEUE_FLUSH, new Bundle(), utteranceId);
            if (result == TextToSpeech.ERROR && generation == androidSpeechGeneration.get()) {
                finishAndroidPlayback(engine, call, generation);
                call.reject("Android rechazó la reproducción de voz.");
            }
        });
    }

    private synchronized void finishAndroidCall(PluginCall call, long generation) {
        if (generation != androidSpeechGeneration.get()) return;
        if (activeAndroidCall == call) activeAndroidCall = null;
    }

    private void resolveAndroidStopped(PluginCall call, String voiceId, long generation) {
        if (generation != androidSpeechGeneration.get()) return;
        finishAndroidCall(call, generation);
        call.resolve(new JSObject().put("voiceId", voiceId).put("stopped", true));
    }

    private void finishAndroidPlayback(TextToSpeech engine, PluginCall call, long generation) {
        if (engine == null || generation != androidSpeechGeneration.get()) return;
        if (activeAndroidTts == engine) activeAndroidTts = null;
        finishAndroidCall(call, generation);
        try { engine.shutdown(); } catch (Exception ignored) {}
    }

    private static boolean isLatinAmericanRegion(String region) {
        if (region == null) return false;
        switch (region.toUpperCase(Locale.ROOT)) {
            case "419": case "AR": case "MX": case "CO": case "CL": case "PE":
            case "UY": case "PY": case "EC": case "BO": case "CR": case "PA":
            case "GT": case "DO": case "SV": case "HN": case "NI": case "VE":
            case "CU": return true;
            default: return false;
        }
    }

    public static boolean isAndroidVoiceId(String voiceId) {
        return voiceId != null && voiceId.startsWith(ANDROID_VOICE_PREFIX) &&
            voiceId.length() > ANDROID_VOICE_PREFIX.length();
    }

    public static boolean isRastroxVoiceAvailable(Context context, String voiceId) {
        if (context == null || isAndroidVoiceId(voiceId)) return isAndroidVoiceId(voiceId);
        Voice voice = findVoice(voiceId);
        if (voice == null) return false;
        File root = new File(new File(context.getFilesDir(), "rastrox-voices"), voice.id);
        File model = findFile(root, ".onnx");
        File tokens = findFile(root, "tokens.txt");
        File phoneme = voice.requiresSharedEspeak
            ? new File(new File(new File(context.getFilesDir(), "rastrox-voices"), "shared"), "espeak-ng-data")
            : findDirectory(root, "espeak-ng-data");
        return model != null && tokens != null && phoneme != null && phoneme.isDirectory();
    }

    /** Speaks one navigation cue with the selected RastroX offline voice. Android
     * system voices are handled by the long-lived navigation service TTS instance. */
    public static void speakOfflineForNavigation(Context context, String text) {
        if (context == null || text == null || text.trim().isEmpty()) return;
        android.content.SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String voiceId = prefs.getString(SELECTED_VOICE, "daniela-ar");
        if (isAndroidVoiceId(voiceId)) return;
        Voice voice = findVoice(voiceId);
        if (voice == null) return;
        File root = new File(new File(context.getFilesDir(), "rastrox-voices"), voice.id);
        File modelFile = findFile(root, ".onnx");
        File tokensFile = findFile(root, "tokens.txt");
        File phonemeData = voice.requiresSharedEspeak
            ? new File(new File(new File(context.getFilesDir(), "rastrox-voices"), "shared"), "espeak-ng-data")
            : findDirectory(root, "espeak-ng-data");
        if (modelFile == null || tokensFile == null || phonemeData == null) return;

        float speed = prefs.getFloat(SELECTED_SPEED, 1.0f);
        long generation = NAVIGATION_SPEECH_GENERATION.incrementAndGet();
        releaseNavigationAudio();
        NAVIGATION_SPEECH_WORKER.execute(() -> {
            OfflineTts engine = null;
            try {
                OfflineTtsVitsModelConfig vits = OfflineTtsVitsModelConfig.builder()
                    .setModel(modelFile.getAbsolutePath()).setTokens(tokensFile.getAbsolutePath())
                    .setDataDir(phonemeData.getAbsolutePath()).build();
                OfflineTtsModelConfig model = OfflineTtsModelConfig.builder().setVits(vits)
                    .setNumThreads(Math.max(1, Math.min(2, Runtime.getRuntime().availableProcessors())))
                    .setDebug(false).setProvider("cpu").build();
                engine = new OfflineTts(OfflineTtsConfig.builder().setModel(model).build());
                GeneratedAudio audio = engine.generate(text.trim(), 0, speed);
                if (generation != NAVIGATION_SPEECH_GENERATION.get()) return;
                playNavigationAudio(audio, generation);
            } catch (Exception error) {
                android.util.Log.w("RastroXTts", "No se pudo reproducir la indicación offline.", error);
            } finally {
                if (engine != null) engine.release();
            }
        });
    }

    public static void stopNavigationSpeech() {
        NAVIGATION_SPEECH_GENERATION.incrementAndGet();
        releaseNavigationAudio();
    }

    private static synchronized void releaseNavigationAudio() {
        AudioTrack track = navigationAudioTrack;
        navigationAudioTrack = null;
        if (track != null) {
            try { track.pause(); } catch (Exception ignored) {}
            try { track.flush(); } catch (Exception ignored) {}
            try { track.stop(); } catch (Exception ignored) {}
            try { track.release(); } catch (Exception ignored) {}
        }
    }

    private static void playNavigationAudio(GeneratedAudio audio, long generation) throws InterruptedException {
        float[] samples = audio.getSamples();
        if (samples == null || samples.length == 0) return;
        int rate = audio.getSampleRate();
        int min = AudioTrack.getMinBufferSize(rate, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT);
        AudioTrack track = new AudioTrack(AudioManager.STREAM_MUSIC, rate, AudioFormat.CHANNEL_OUT_MONO,
            AudioFormat.ENCODING_PCM_16BIT, Math.max(min, 8192), AudioTrack.MODE_STREAM);
        synchronized (RastroXTtsPlugin.class) {
            if (generation != NAVIGATION_SPEECH_GENERATION.get()) {
                track.release();
                return;
            }
            navigationAudioTrack = track;
        }
        track.play();
        short[] pcm = new short[4096];
        for (int offset = 0; offset < samples.length && generation == NAVIGATION_SPEECH_GENERATION.get(); offset += pcm.length) {
            int count = Math.min(pcm.length, samples.length - offset);
            for (int i = 0; i < count; i++) pcm[i] = (short) Math.round(
                Math.max(-1.0f, Math.min(1.0f, samples[offset + i])) * 32767.0f);
            int written = 0;
            while (written < count && generation == NAVIGATION_SPEECH_GENERATION.get()) {
                int n = track.write(pcm, written, count - written);
                if (n < 0) throw new IllegalStateException("No se pudo reproducir el audio de navegación");
                written += n;
            }
        }
        while (generation == NAVIGATION_SPEECH_GENERATION.get() &&
            navigationAudioTrack == track && track.getPlaybackHeadPosition() < samples.length) Thread.sleep(20);
        synchronized (RastroXTtsPlugin.class) {
            if (navigationAudioTrack == track) {
                navigationAudioTrack = null;
                try { track.stop(); } catch (Exception ignored) {}
                track.release();
            }
        }
    }

    private void stopAndroidPlayback() {
        long generation = androidSpeechGeneration.incrementAndGet();
        TextToSpeech engine = activeAndroidTts;
        activeAndroidTts = null;
        PluginCall call = activeAndroidCall;
        activeAndroidCall = null;
        if (engine != null) {
            try { engine.stop(); } catch (Exception ignored) {}
            try { engine.shutdown(); } catch (Exception ignored) {}
        }
        if (call != null) {
            call.resolve(new JSObject().put("voiceId", getSelectedVoice()).put("stopped", true));
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        speechGeneration.incrementAndGet();
        stopPlayback();
        stopAndroidPlayback();
        stopNavigationSpeech();
        call.resolve();
    }

    private void playAudio(GeneratedAudio audio, long generation) throws InterruptedException {
        float[] samples = audio.getSamples();
        if (samples == null || samples.length == 0) return;
        int sampleRate = audio.getSampleRate();
        int minBuffer = AudioTrack.getMinBufferSize(
            sampleRate, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT);
        AudioTrack track = new AudioTrack(
            AudioManager.STREAM_MUSIC, sampleRate, AudioFormat.CHANNEL_OUT_MONO,
            AudioFormat.ENCODING_PCM_16BIT, Math.max(minBuffer, 8192), AudioTrack.MODE_STREAM);
        audioTrack = track;
        track.play();
        short[] pcm = new short[4096];
        for (int offset = 0; offset < samples.length && audioTrack == track && generation == speechGeneration.get(); offset += pcm.length) {
            int count = Math.min(pcm.length, samples.length - offset);
            for (int i = 0; i < count; i++) {
                float value = Math.max(-1.0f, Math.min(1.0f, samples[offset + i]));
                pcm[i] = (short) Math.round(value * 32767.0f);
            }
            int written = 0;
            while (written < count && audioTrack == track && generation == speechGeneration.get()) {
                int n = track.write(pcm, written, count - written);
                if (n < 0) throw new IllegalStateException("No se pudo reproducir el audio");
                written += n;
            }
        }
        while (audioTrack == track && generation == speechGeneration.get() && track.getPlaybackHeadPosition() < samples.length) Thread.sleep(20);
        // stopPlayback() owns release when another call cancels this track.
        if (audioTrack == track) {
            audioTrack = null;
            try { track.stop(); } catch (Exception ignored) {}
            track.release();
        }
    }

    private void stopPlayback() {
        AudioTrack track = audioTrack;
        audioTrack = null;
        if (track != null) {
            try { track.pause(); } catch (Exception ignored) {}
            try { track.flush(); } catch (Exception ignored) {}
            try { track.stop(); } catch (Exception ignored) {}
            try { track.release(); } catch (Exception ignored) {}
        }
    }

    private void installArchiveVoice(Voice voice) throws Exception {
        File parent = voiceRoot();
        File archive = new File(parent, voice.id + ".tar.bz2.part");
        File downloaded = new File(parent, voice.id + ".tar.bz2");
        File staging = new File(parent, voice.id + ".installing");
        archive.delete();
        deleteRecursively(staging);
        downloadAndVerify(voice.archiveUrl, voice.sha256, "SHA-256", archive, MAX_ARCHIVE_BYTES);
        if (!archive.renameTo(downloaded)) throw new IllegalStateException("No se pudo finalizar la descarga");
        extractTarBz2(downloaded, staging);
        File model = findFile(staging, ".onnx");
        File tokens = findFile(staging, "tokens.txt");
        File espeak = findDirectory(staging, "espeak-ng-data");
        if (model == null || tokens == null || espeak == null) {
            deleteRecursively(staging);
            throw new IllegalStateException("El archivo no contiene el modelo Piper completo");
        }
        if (!getSharedEspeakDirectory().isDirectory()) {
            copyDirectory(espeak, getSharedEspeakDirectory());
        }
        replaceInstalledDirectory(staging, getVoiceDirectory(voice));
        downloaded.delete();
    }

    private void installLaura(Voice voice) throws Exception {
        File parent = voiceRoot();
        File staging = new File(parent, voice.id + ".installing");
        deleteRecursively(staging);
        if (!staging.mkdirs()) throw new IllegalStateException("No se pudo preparar Laura");
        File rawModel = new File(staging, "model.raw.onnx");
        File model = new File(staging, "model.onnx");
        File config = new File(staging, "model.onnx.json");
        File tokens = new File(staging, "tokens.txt");
        downloadAndVerify(voice.archiveUrl, voice.sha256, "SHA-256", rawModel, 120 * 1024 * 1024);
        downloadAndVerify(
            "https://huggingface.co/HirCoir/Piper-TTS-Laura/resolve/f094ac04a60b2c8ee27c4a8c6fec2f2d2066c05e/es_MX-laura-high.onnx.json",
            "ca1251b2638f63e71729089d5f9a950222640e9f", "SHA-1", config, 256 * 1024);
        JSONObject metadata = new JSONObject(readText(config));
        JSONObject language = metadata.getJSONObject("language");
        JSONObject espeak = metadata.getJSONObject("espeak");
        JSONObject audio = metadata.getJSONObject("audio");
        writeTokens(metadata.getJSONObject("phoneme_id_map"), tokens);
        appendOnnxMetadata(rawModel, model, new String[][] {
            {"model_type", "vits"},
            {"comment", "piper"},
            {"language", language.optString("name_english", "Spanish")},
            {"voice", espeak.optString("voice", "es-419")},
            {"has_espeak", "1"},
            {"n_speakers", String.valueOf(metadata.optInt("num_speakers", 1))},
            {"sample_rate", String.valueOf(audio.optInt("sample_rate", 22050))}
        });
        rawModel.delete();
        config.delete();
        if (!model.isFile() || !tokens.isFile() || !getSharedEspeakDirectory().isDirectory()) {
            deleteRecursively(staging);
            throw new IllegalStateException("Laura no quedó preparada correctamente");
        }
        replaceInstalledDirectory(staging, getVoiceDirectory(voice));
    }

    private void installAlejo(Voice voice) throws Exception {
        File parent = voiceRoot();
        File staging = new File(parent, voice.id + ".installing");
        deleteRecursively(staging);
        if (!staging.mkdirs()) throw new IllegalStateException("No se pudo preparar Alejo");

        File rawModel = new File(staging, "model.raw.onnx");
        File model = new File(staging, "model.onnx");
        File config = new File(staging, "model.onnx.json");
        File tokens = new File(staging, "tokens.txt");

        downloadAndVerify(voice.archiveUrl, voice.sha256, "SHA-256", rawModel, 120 * 1024 * 1024);
        downloadAndVerify(
            "https://huggingface.co/datasets/igortamara/slr-co-male-training-piper/resolve/bf81351f9c32b00fbbfdf1fd55f8c39f77f462b9/model.onnx.json",
            "8b4b77262239780d66d7b84a85b5561894a6f271", "SHA-1", config, 256 * 1024);

        JSONObject metadata = new JSONObject(readText(config));
        JSONObject audio = metadata.getJSONObject("audio");
        writeTokens(metadata.getJSONObject("phoneme_id_map"), tokens);
        appendOnnxMetadata(rawModel, model, new String[][] {
            {"model_type", "vits"},
            {"comment", "piper"},
            {"language", "Spanish"},
            {"voice", "es-419"},
            {"has_espeak", "1"},
            {"n_speakers", String.valueOf(metadata.optInt("num_speakers", 1))},
            {"sample_rate", String.valueOf(audio.optInt("sample_rate", 22050))}
        });
        rawModel.delete();
        config.delete();
        if (!model.isFile() || !tokens.isFile() || !getSharedEspeakDirectory().isDirectory()) {
            deleteRecursively(staging);
            throw new IllegalStateException("Alejo no quedó preparado correctamente");
        }
        replaceInstalledDirectory(staging, getVoiceDirectory(voice));
    }

    private void downloadAndVerify(String url, String expected, String algorithm, File target, int maxBytes) throws Exception {
        if (expected == null || expected.isEmpty()) throw new IllegalStateException("Falta el checksum del modelo");
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        connection.setConnectTimeout(20000);
        connection.setReadTimeout(60000);
        connection.setInstanceFollowRedirects(true);
        connection.setRequestProperty("User-Agent", "RastroX-Android");
        try {
            int status = connection.getResponseCode();
            if (status != HttpURLConnection.HTTP_OK) throw new IllegalStateException("HTTP " + status);
            long declared = connection.getContentLengthLong();
            if (declared > maxBytes) throw new IllegalStateException("El paquete supera el tamaño permitido");
            MessageDigest digest = MessageDigest.getInstance(algorithm);
            long total = 0;
            try (InputStream input = new BufferedInputStream(connection.getInputStream());
                 FileOutputStream output = new FileOutputStream(target)) {
                byte[] buffer = new byte[64 * 1024];
                int count;
                while ((count = input.read(buffer)) != -1) {
                    total += count;
                    if (total > maxBytes) throw new IllegalStateException("Descarga demasiado grande");
                    digest.update(buffer, 0, count);
                    output.write(buffer, 0, count);
                }
                output.getFD().sync();
            }
            String actual = toHex(digest.digest());
            if (!expected.equalsIgnoreCase(actual)) {
                target.delete();
                throw new SecurityException("El checksum no coincide con el catálogo");
            }
        } finally {
            connection.disconnect();
        }
    }

    private void extractTarBz2(File archive, File destination) throws Exception {
        if (!destination.mkdirs()) throw new IllegalStateException("No se pudo preparar la instalación");
        long expanded = 0;
        try (TarArchiveInputStream input = new TarArchiveInputStream(
                new BZip2CompressorInputStream(new BufferedInputStream(new FileInputStream(archive))))) {
            TarArchiveEntry entry;
            byte[] buffer = new byte[32 * 1024];
            while ((entry = input.getNextTarEntry()) != null) {
                String name = entry.getName().replace('\\', '/');
                if (name.startsWith("/") || name.contains("../") || name.equals("..")) throw new SecurityException("Ruta no válida dentro del modelo");
                if (entry.isSymbolicLink() || entry.isLink()) throw new SecurityException("El paquete contiene enlaces no permitidos");
                File output = new File(destination, name);
                String root = destination.getCanonicalPath() + File.separator;
                if (!output.getCanonicalPath().startsWith(root)) throw new SecurityException("Ruta fuera del directorio de voz");
                if (entry.isDirectory()) {
                    if (!output.isDirectory() && !output.mkdirs()) throw new IllegalStateException("No se pudo crear un directorio");
                    continue;
                }
                if (!entry.isFile()) continue;
                File parent = output.getParentFile();
                if (!parent.isDirectory() && !parent.mkdirs()) throw new IllegalStateException("No se pudo crear un directorio");
                try (BufferedOutputStream out = new BufferedOutputStream(new FileOutputStream(output))) {
                    int count;
                    while ((count = input.read(buffer)) != -1) {
                        expanded += count;
                        if (expanded > MAX_UNPACKED_BYTES) throw new IllegalStateException("El modelo descomprimido supera el límite");
                        out.write(buffer, 0, count);
                    }
                }
            }
        }
    }

    private static void writeTokens(JSONObject phonemeMap, File output) throws Exception {
        // Piper token IDs, not hash-map iteration order, define token ordering.
        java.util.TreeMap<Integer, String> tokens = new java.util.TreeMap<>();
        Iterator<String> keys = phonemeMap.keys();
        while (keys.hasNext()) {
            String symbol = keys.next();
            Object value = phonemeMap.get(symbol);
            int id = value instanceof org.json.JSONArray
                ? ((org.json.JSONArray) value).getInt(0) : ((Number) value).intValue();
            String previous = tokens.put(id, symbol);
            if (previous != null) {
                throw new IllegalArgumentException("ID de fonema duplicado: " + id);
            }
        }
        try (OutputStream stream = new BufferedOutputStream(new FileOutputStream(output))) {
            for (java.util.Map.Entry<Integer, String> token : tokens.entrySet()) {
                stream.write((token.getValue() + " " + token.getKey() + "\n").getBytes("UTF-8"));
            }
        }
    }

    private static String readText(File file) throws Exception {
        StringBuilder text = new StringBuilder();
        try (InputStream input = new FileInputStream(file)) {
            byte[] bytes = new byte[8192];
            int n;
            while ((n = input.read(bytes)) != -1) text.append(new String(bytes, 0, n, "UTF-8"));
        }
        return text.toString();
    }

    private static void appendOnnxMetadata(File input, File output, String[][] properties) throws Exception {
        try (InputStream in = new BufferedInputStream(new FileInputStream(input));
             OutputStream out = new BufferedOutputStream(new FileOutputStream(output))) {
            byte[] buffer = new byte[128 * 1024];
            int count;
            while ((count = in.read(buffer)) != -1) out.write(buffer, 0, count);
            for (String[] property : properties) {
                byte[] key = property[0].getBytes("UTF-8");
                byte[] value = property[1].getBytes("UTF-8");
                java.io.ByteArrayOutputStream item = new java.io.ByteArrayOutputStream();
                writeProtoBytes(item, 1, key);
                writeProtoBytes(item, 2, value);
                writeVarint(out, (14 << 3) | 2); // ModelProto.metadata_props
                writeVarint(out, item.size());
                item.writeTo(out);
            }
            out.flush();
        }
    }

    private static void writeProtoBytes(OutputStream out, int field, byte[] bytes) throws Exception {
        writeVarint(out, (field << 3) | 2);
        writeVarint(out, bytes.length);
        out.write(bytes);
    }

    private static void writeVarint(OutputStream out, int value) throws Exception {
        while ((value & ~0x7f) != 0) {
            out.write((value & 0x7f) | 0x80);
            value >>>= 7;
        }
        out.write(value);
    }

    private void replaceInstalledDirectory(File staging, File target) {
        deleteRecursively(target);
        if (!staging.renameTo(target)) throw new IllegalStateException("No se pudo finalizar la instalación");
    }

    private void copyDirectory(File source, File target) throws Exception {
        if (!source.exists()) throw new IllegalStateException("No se encontró espeak-ng-data");
        if (!target.exists() && !target.mkdirs()) throw new IllegalStateException("No se pudo crear el diccionario compartido");
        File[] children = source.listFiles();
        if (children == null) return;
        for (File child : children) {
            File dest = new File(target, child.getName());
            if (child.isDirectory()) copyDirectory(child, dest);
            else try (InputStream in = new FileInputStream(child); OutputStream out = new FileOutputStream(dest)) {
                byte[] b = new byte[32768]; int n;
                while ((n = in.read(b)) != -1) out.write(b, 0, n);
            }
        }
    }

    private File voiceRoot() {
        File root = new File(getContext().getFilesDir(), "rastrox-voices");
        if (!root.exists()) root.mkdirs();
        return root;
    }

    private File getVoiceDirectory(Voice voice) {
        return new File(voiceRoot(), voice.id);
    }

    private File getSharedEspeakDirectory() {
        return new File(new File(voiceRoot(), "shared"), "espeak-ng-data");
    }

    private String getSelectedVoice() {
        return getContext().getSharedPreferences(PREFS, 0).getString(SELECTED_VOICE, "");
    }

    private static Voice findVoice(String id) {
        if (id == null) return null;
        for (Voice voice : VOICES) if (voice.id.equals(id)) return voice;
        return null;
    }

    private static File findFile(File root, String suffixOrName) {
        File[] children = root.listFiles();
        if (children == null) return null;
        for (File child : children) {
            if (child.isDirectory()) {
                File found = findFile(child, suffixOrName);
                if (found != null) return found;
            } else if (child.getName().equals(suffixOrName) || child.getName().toLowerCase(Locale.ROOT).endsWith(suffixOrName)) {
                return child;
            }
        }
        return null;
    }

    private static File findDirectory(File root, String exactName) {
        File[] children = root.listFiles();
        if (children == null) return null;
        for (File child : children) {
            if (child.isDirectory() && child.getName().equals(exactName)) return child;
            if (child.isDirectory()) {
                File found = findDirectory(child, exactName);
                if (found != null) return found;
            }
        }
        return null;
    }

    private static String toHex(byte[] bytes) {
        StringBuilder result = new StringBuilder(bytes.length * 2);
        for (byte value : bytes) result.append(String.format(Locale.ROOT, "%02x", value & 0xff));
        return result.toString();
    }

    private static void deleteRecursively(File path) {
        if (path == null || !path.exists()) return;
        if (path.isDirectory()) {
            File[] children = path.listFiles();
            if (children != null) for (File child : children) deleteRecursively(child);
        }
        path.delete();
    }

    private static final class Voice {
        final String id, name, region, locale, gender, quality, license, archiveUrl, sha256, attribution;
        final boolean genderVerified, nonCommercialOnly, requiresSharedEspeak;
        Voice(String id, String name, String region, String locale, String gender, boolean genderVerified,
              String quality, String license, String archiveUrl, String sha256,
              boolean nonCommercialOnly, boolean requiresSharedEspeak, String attribution) {
            this.id = id; this.name = name; this.region = region; this.locale = locale; this.gender = gender;
            this.genderVerified = genderVerified; this.quality = quality; this.license = license;
            this.archiveUrl = archiveUrl; this.sha256 = sha256; this.nonCommercialOnly = nonCommercialOnly;
            this.requiresSharedEspeak = requiresSharedEspeak; this.attribution = attribution;
        }
    }
}