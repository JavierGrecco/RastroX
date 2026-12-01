// Copyright 2024 Xiaomi Corporation
// Adapted from sherpa-onnx v1.13.8 Java API (Apache-2.0).
package com.k2fsa.sherpa.onnx;

public final class GeneratedAudio {
    private final float[] samples;
    private final int sampleRate;

    public GeneratedAudio(float[] samples, int sampleRate) {
        this.samples = samples;
        this.sampleRate = sampleRate;
    }

    public float[] getSamples() {
        return samples;
    }

    public int getSampleRate() {
        return sampleRate;
    }
}
