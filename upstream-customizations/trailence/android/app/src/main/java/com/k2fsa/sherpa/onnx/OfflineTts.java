// Copyright 2024 Xiaomi Corporation
// Adapted from sherpa-onnx v1.13.8 Java API (Apache-2.0).
package com.k2fsa.sherpa.onnx;

/** Minimal offline VITS API used by RastroX; the matching JNI ABI is shipped separately. */
public final class OfflineTts {
    private long ptr;

    static {
        System.loadLibrary("onnxruntime");
        System.loadLibrary("sherpa-onnx-jni");
    }

    public OfflineTts(OfflineTtsConfig config) {
        ptr = newFromFile(config);
        if (ptr == 0) {
            throw new IllegalArgumentException("No se pudo inicializar el motor de voz");
        }
    }

    public int getSampleRate() {
        return getSampleRate(ptr);
    }

    public GeneratedAudio generate(String text, int speakerId, float speed) {
        if (ptr == 0) throw new IllegalStateException("Motor de voz liberado");
        return generateImpl(ptr, text, speakerId, speed);
    }

    public void release() {
        if (ptr != 0) {
            delete(ptr);
            ptr = 0;
        }
    }

    private native void delete(long ptr);
    private native int getSampleRate(long ptr);
    private native int getNumSpeakers(long ptr);
    private native GeneratedAudio generateImpl(long ptr, String text, int sid, float speed);
    private native long newFromFile(OfflineTtsConfig config);
}
