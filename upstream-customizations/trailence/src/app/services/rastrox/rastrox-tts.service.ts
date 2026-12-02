import { Injectable } from '@angular/core';
import { registerPlugin } from '@capacitor/core';

export interface RastroXTtsVoice {
  id: string;
  name: string;
  region: string;
  locale: string;
  gender: 'female' | 'male' | 'unknown';
  genderVerified: boolean;
  quality: string;
  license: string;
  attribution: string;
  nonCommercialOnly: boolean;
  installed: boolean;
  canInstall: boolean;
  source: 'rastrox' | 'android';
  requiresNetwork: boolean;
  engine: string;
}

interface RastroXTtsPlugin {
  getVoices(): Promise<{voices: RastroXTtsVoice[], selectedVoice: string}>;
  downloadVoice(options: {voiceId: string, acceptNonCommercial: boolean}): Promise<{voiceId: string, installed: boolean}>;
  selectVoice(options: {voiceId: string}): Promise<{voiceId: string}>;
  deleteVoice(options: {voiceId: string}): Promise<void>;
  speak(options: {text: string, voiceId?: string, speed: number}): Promise<{voiceId: string, sampleRate: number, sampleCount: number}>;
  stop(): Promise<void>;
  setSpeed(options: {speed: number}): Promise<{speed: number}>;
}

const nativeTts = registerPlugin<RastroXTtsPlugin>('RastroXTts');

@Injectable({ providedIn: 'root' })
export class RastroXTtsService {
  getVoices(): Promise<{voices: RastroXTtsVoice[], selectedVoice: string}> {
    return nativeTts.getVoices();
  }

  downloadVoice(voiceId: string, acceptNonCommercial = false): Promise<{voiceId: string, installed: boolean}> {
    return nativeTts.downloadVoice({voiceId, acceptNonCommercial});
  }

  selectVoice(voiceId: string): Promise<{voiceId: string}> {
    return nativeTts.selectVoice({voiceId});
  }

  deleteVoice(voiceId: string): Promise<void> {
    return nativeTts.deleteVoice({voiceId});
  }

  speak(text: string, speed = 1, voiceId?: string): Promise<{voiceId: string, sampleRate: number, sampleCount: number}> {
    return nativeTts.speak({text, speed, voiceId});
  }

  stop(): Promise<void> {
    return nativeTts.stop();
  }

  setSpeed(speed: number): Promise<{speed: number}> {
    return nativeTts.setSpeed({speed});
  }
}