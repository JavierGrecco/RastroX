import { Injectable } from '@angular/core';
import { Capacitor, PluginListenerHandle, registerPlugin } from '@capacitor/core';
import { BehaviorSubject } from 'rxjs';
import { GeolocationService } from '@trailence/services/geolocation/geolocation.service';
import { ScreenLockService } from '@trailence/services/screen-lock/screen-lock.service';

export interface RastroxNavigationTurnHint {
  latitude: number;
  longitude: number;
  command: string;
  exitNumber: number;
  message?: string;
  distanceToNextMeters?: number;
  trackIndex?: number;
  angle?: number;
}

export interface RastroxNavigationStatus {
  active: boolean;
  paused: boolean;
  status: string;
  message: string;
  name: string;
  mode: 'route' | 'activity';
  language: 'es-419';
  voiceAvailable: boolean;
  instruction: string;
  distanceRemainingMeters: number;
  progress: number;
  offRoute: boolean;
  arrived: boolean;
}

interface NativeNavigationPlugin {
  startNavigation(options: {
    name: string;
    mode: 'route' | 'activity';
    language: 'es-419';
    segments: number[][][];
    turnHints?: RastroxNavigationTurnHint[];
  }): Promise<{started: boolean; mode: 'route' | 'activity'; language: 'es-419'; turnHints?: number}>;
  pauseNavigation(): Promise<{accepted: boolean}>;
  resumeNavigation(): Promise<{accepted: boolean}>;
  repeatInstruction(): Promise<{accepted: boolean}>;
  stopNavigation(): Promise<{accepted: boolean}>;
  getStatus(): Promise<Partial<RastroxNavigationStatus>>;
  openVoiceSettings(): Promise<{opened: boolean}>;
  addListener(
    eventName: 'guidanceUpdate',
    listener: (status: Partial<RastroxNavigationStatus>) => void,
  ): Promise<PluginListenerHandle>;
}

const nativeNavigation = registerPlugin<NativeNavigationPlugin>('RastroxNavigation');

const INACTIVE_STATUS: RastroxNavigationStatus = {
  active: false,
  paused: false,
  status: 'stopped',
  message: '',
  name: '',
  mode: 'route',
  language: 'es-419',
  voiceAvailable: false,
  instruction: '',
  distanceRemainingMeters: 0,
  progress: 0,
  offRoute: false,
  arrived: false,
};

@Injectable({providedIn: 'root'})
export class RastroxNavigationService {
  private readonly _status$ = new BehaviorSubject<RastroxNavigationStatus>(INACTIVE_STATUS);
  private listener?: PluginListenerHandle;
  private listenerSetup?: Promise<void>;

  public readonly status$ = this._status$.asObservable();
  public get status(): RastroxNavigationStatus { return this._status$.value; }
  public get active(): boolean { return this._status$.value.active; }
  public get paused(): boolean { return this._status$.value.paused; }
  public get supported(): boolean { return Capacitor.getPlatform() === 'android'; }

  constructor(
    private readonly geolocation: GeolocationService,
    private readonly screenLock: ScreenLockService,
  ) {
    if (this.supported) {
      this.listenerSetup = nativeNavigation.addListener('guidanceUpdate', event => {
        this.applyStatus(event);
      }).then(handle => {
        this.listener = handle;
      }).catch(() => undefined);
      void this.refreshStatus();
    }
  }

  public async startRoute(
    name: string,
    sourceSegments: Array<Array<{lat: number; lng: number}>>,
    sourceHints: RastroxNavigationTurnHint[] = [],
  ): Promise<RastroxNavigationStatus> {
    this.assertSupported();
    const segments = this.toNativeSegments(sourceSegments);
    if (segments.length === 0) {
      throw new Error('El recorrido no tiene segmentos GPS suficientes para navegar.');
    }
    await this.geolocation.needsPermission();
    await this.ensureListener();
    await nativeNavigation.startNavigation({
      name: name || 'Recorrido',
      mode: 'route',
      language: 'es-419',
      segments,
      turnHints: sourceHints.filter(hint =>
        Number.isFinite(hint.latitude) && Number.isFinite(hint.longitude) &&
        Math.abs(hint.latitude) <= 90 && Math.abs(hint.longitude) <= 180
      ).slice(0, 5000),
    });
    this.applyStatus({
      active: true,
      paused: false,
      status: 'starting',
      message: 'Iniciando navegación con GPS y voz en español latinoamericano.',
      name: name || 'Recorrido',
      mode: 'route',
      language: 'es-419',
    });
    void this.refreshStatus();
    return this._status$.value;
  }

  /**
   * Activity recording without a preloaded route still gets background GPS
   * voice feedback and distance milestones. Turn-by-turn cues require a route.
   */
  public async startActivity(name: string): Promise<RastroxNavigationStatus> {
    this.assertSupported();
    await this.geolocation.needsPermission();
    await this.ensureListener();
    await nativeNavigation.startNavigation({
      name: name || 'Actividad GPS',
      mode: 'activity',
      language: 'es-419',
      segments: [],
    });
    this.applyStatus({
      active: true,
      paused: false,
      status: 'starting',
      message: 'Actividad GPS iniciada. Voz configurada en español latinoamericano.',
      name: name || 'Actividad GPS',
      mode: 'activity',
      language: 'es-419',
    });
    void this.refreshStatus();
    return this._status$.value;
  }

  public async pause(): Promise<void> {
    if (!this.supported || !this.active || this.paused) return;
    await nativeNavigation.pauseNavigation();
    this.applyStatus({active: true, paused: true, status: 'paused', message: 'Navegación pausada.'});
  }

  public async resume(): Promise<void> {
    if (!this.supported || !this.active || !this.paused) return;
    await nativeNavigation.resumeNavigation();
    this.applyStatus({active: true, paused: false, status: 'active', message: 'Navegación reanudada.'});
  }

  public async repeatInstruction(): Promise<void> {
    if (!this.supported || !this.active) return;
    await nativeNavigation.repeatInstruction();
  }

  public async stop(): Promise<void> {
    if (!this.supported) return;
    await nativeNavigation.stopNavigation();
    this.applyStatus({...INACTIVE_STATUS, status: 'stopped', message: 'Navegación finalizada.'});
  }

  public async openVoiceSettings(): Promise<void> {
    this.assertSupported();
    await nativeNavigation.openVoiceSettings();
  }

  public async refreshStatus(): Promise<RastroxNavigationStatus> {
    if (!this.supported) return this._status$.value;
    try {
      const status = await nativeNavigation.getStatus();
      this.applyStatus(status);
    } catch {
      // The native module may not be ready during the first WebView bootstrap.
    }
    return this._status$.value;
  }

  public async dispose(): Promise<void> {
    await this.listener?.remove();
    this.listener = undefined;
  }

  private async ensureListener(): Promise<void> {
    if (this.listenerSetup) await this.listenerSetup;
  }

  private applyStatus(status: Partial<RastroxNavigationStatus>): void {
    const previous = this._status$.value;
    const next = {...previous, ...status, language: 'es-419' as const};
    this._status$.next(next);
    if (previous.active !== next.active || previous.paused !== next.paused) {
      void this.setScreenAwake(next.active && !next.paused);
    }
  }

  private async setScreenAwake(enabled: boolean): Promise<void> {
    if (!this.supported) return;
    try {
      await this.screenLock.set(enabled);
    } catch {
      // GPS/voice navigation must remain usable even if the display flag fails.
    }
  }

  private toNativeSegments(
    source: Array<Array<{lat: number; lng: number}>>,
  ): number[][][] {
    const result: number[][][] = [];
    let remaining = 60000;
    for (const segment of source) {
      if (!Array.isArray(segment) || segment.length < 2 || remaining <= 0) continue;
      const stride = Math.max(1, Math.ceil(segment.length / remaining));
      const points: number[][] = [];
      for (let i = 0; i < segment.length && points.length < remaining; i += stride) {
        const point = segment[i];
        if (!Number.isFinite(point?.lat) || !Number.isFinite(point?.lng)) continue;
        if (point.lat < -90 || point.lat > 90 || point.lng < -180 || point.lng > 180) continue;
        points.push([point.lat, point.lng]);
      }
      const last = segment[segment.length - 1];
      if (points.length > 0 && last && Number.isFinite(last.lat) && Number.isFinite(last.lng)) {
        const finalPoint = [last.lat, last.lng];
        const existing = points[points.length - 1];
        if (existing[0] !== finalPoint[0] || existing[1] !== finalPoint[1]) {
          if (points.length >= remaining) points[points.length - 1] = finalPoint;
          else points.push(finalPoint);
        }
      }
      if (points.length >= 2) {
        result.push(points);
        remaining -= points.length;
      }
    }
    return result;
  }

  private assertSupported(): void {
    if (!this.supported) {
      throw new Error('La navegación GPS hablada en segundo plano está disponible en la app Android de RastroX.');
    }
  }
}
