import { Injectable } from '@angular/core';
import { Capacitor, PluginListenerHandle, registerPlugin } from '@capacitor/core';
import { BehaviorSubject } from 'rxjs';
import { GeolocationService } from '@trailence/services/geolocation/geolocation.service';
import { ScreenLockService } from '@trailence/services/screen-lock/screen-lock.service';
import { RastroxTripPlanningService } from '@trailence/services/rastrox/rastrox-trip-planning.service';
import { RastroxStreetRerouteProfile } from './rastrox-road-reroute.utils';

export type RastroxActivityType = 'walking' | 'cycling' | 'kayak' | 'driving';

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
  currentLatitude?: number;
  currentLongitude?: number;
  gpsAccuracyMeters?: number;
  currentFixTimestampMs?: number;
  activityType: RastroxActivityType;
  distanceCoveredMeters: number;
  currentSpeedMetersPerSecond: number;
  averageSpeedMetersPerSecond: number;
  movingTimeSeconds: number;
}

interface NativeNavigationPlugin {
  startNavigation(options: {
    name: string;
    mode: 'route' | 'activity';
    language: 'es-419';
    segments: number[][][];
    turnHints?: RastroxNavigationTurnHint[];
    activityType: RastroxActivityType;
  }): Promise<{started: boolean; mode: 'route' | 'activity'; language: 'es-419'; turnHints?: number}>;
  pauseNavigation(): Promise<{accepted: boolean}>;
  resumeNavigation(): Promise<{accepted: boolean}>;
  repeatInstruction(): Promise<{accepted: boolean}>;
  stopNavigation(): Promise<{accepted: boolean}>;
  replaceNavigationRoute(options: {segments: number[][][]; turnHints?: RastroxNavigationTurnHint[]}): Promise<{accepted: boolean}>;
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
  activityType: 'walking',
  distanceCoveredMeters: 0,
  currentSpeedMetersPerSecond: 0,
  averageSpeedMetersPerSecond: 0,
  movingTimeSeconds: 0,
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
  private routeContext?: {
    name: string;
    destination: {latitude: number; longitude: number};
    enabled: boolean;
    profile?: RastroxStreetRerouteProfile;
    attempts: number;
    lastAttemptAt: number;
  };
  private rerouteInProgress = false;
  private readonly maxStreetRerouteAttempts = 2;
  private readonly streetRerouteCooldownMs = 60000;

  public readonly status$ = this._status$.asObservable();
  public get status(): RastroxNavigationStatus { return this._status$.value; }
  public get active(): boolean { return this._status$.value.active; }
  public get paused(): boolean { return this._status$.value.paused; }
  public get supported(): boolean { return Capacitor.getPlatform() === 'android'; }
  public get streetRerouteEnabled(): boolean { return this.routeContext?.enabled === true; }
  public get canStreetReroute(): boolean { return this.active && this.status.mode === 'route' && !!this.routeContext; }

  constructor(
    private readonly geolocation: GeolocationService,
    private readonly screenLock: ScreenLockService,
    private readonly tripPlanning: RastroxTripPlanningService,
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
    rerouteOptions: {enabled?: boolean; profile?: RastroxStreetRerouteProfile; activityType?: RastroxActivityType} = {},
  ): Promise<RastroxNavigationStatus> {
    this.assertSupported();
    const segments = this.toNativeSegments(sourceSegments);
    if (segments.length === 0) {
      throw new Error('El recorrido no tiene segmentos GPS suficientes para navegar.');
    }
    await this.geolocation.needsPermission();
    await this.ensureListener();
    const finalPoint = [...sourceSegments].reverse().find(segment => segment.length >= 2)?.at(-1);
    this.routeContext = finalPoint && Number.isFinite(finalPoint.lat) && Number.isFinite(finalPoint.lng)
      ? {
          name: name || 'Recorrido',
          destination: {latitude: finalPoint.lat, longitude: finalPoint.lng},
          enabled: rerouteOptions.enabled === true && !!rerouteOptions.profile,
          profile: rerouteOptions.profile,
          attempts: 0,
          lastAttemptAt: 0,
        }
      : undefined;
    await nativeNavigation.startNavigation({
      name: name || 'Recorrido',
      mode: 'route',
      language: 'es-419',
      segments,
      activityType: rerouteOptions.activityType ?? 'driving',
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
      activityType: rerouteOptions.activityType ?? 'driving',
      distanceCoveredMeters: 0,
      currentSpeedMetersPerSecond: 0,
      averageSpeedMetersPerSecond: 0,
      movingTimeSeconds: 0,
      language: 'es-419',
    });
    void this.refreshStatus();
    return this._status$.value;
  }

  /**
   * Activity recording without a preloaded route still gets background GPS
   * voice feedback and distance milestones. Turn-by-turn cues require a route.
   */
  public async startActivity(name: string, activityType: RastroxActivityType = 'walking'): Promise<RastroxNavigationStatus> {
    this.assertSupported();
    this.routeContext = undefined;
    await this.geolocation.needsPermission();
    await this.ensureListener();
    await nativeNavigation.startNavigation({
      name: name || 'Actividad GPS',
      mode: 'activity',
      activityType,
      language: 'es-419',
      segments: [],
    });
    this.applyStatus({
      active: true,
      paused: false,
      status: 'starting',
      message: 'Actividad GPS iniciada. Voz configurada en español latinoamericano.',
      name: name || 'Actividad GPS',
      activityType,
      distanceCoveredMeters: 0,
      currentSpeedMetersPerSecond: 0,
      averageSpeedMetersPerSecond: 0,
      movingTimeSeconds: 0,
      mode: 'activity',
      language: 'es-419',
    });
    void this.refreshStatus();
    return this._status$.value;
  }

  /** Enable online auto-recalculation after the user explicitly consents. */
  public async enableStreetReroute(profile: RastroxStreetRerouteProfile): Promise<void> {
    if (!this.active || this.status.mode !== 'route' || !this.routeContext) {
      throw new Error('El recálculo por calles requiere una ruta cargada y navegación activa.');
    }
    const credentials = await this.tripPlanning.credentialStatus();
    if (!credentials.openRouteServiceConfigured) {
      throw new Error('Configurá primero una clave de OpenRouteService en Ajustes → Configurar APIs. No activé el recálculo.');
    }
    this.routeContext.enabled = true;
    this.routeContext.profile = profile;
    this.routeContext.attempts = 0;
    this.routeContext.lastAttemptAt = 0;
    if (this.status.offRoute) void this.tryStreetReroute(this.status);
  }

  public disableStreetReroute(): void {
    if (this.routeContext) this.routeContext.enabled = false;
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
    if (previous.offRoute && !next.offRoute && this.routeContext) {
      this.routeContext.attempts = 0;
    }
    // Keep checking fresh GPS fixes while off-route; tryStreetReroute itself applies
    // accuracy, cooldown, attempt-count, privacy-consent and street-only guards.
    if (next.active && !next.paused && next.offRoute) void this.tryStreetReroute(next);
    if (!next.active) this.routeContext = undefined;
  }

  public async recalculateStreetRouteNow(): Promise<void> {
    const context = this.routeContext;
    if (!context?.enabled || !context.profile || !this.active || this.paused) {
      throw new Error('Activá primero el recálculo por calles en una navegación de ruta.');
    }
    // Manual requests are explicit user actions; reset the small automatic retry budget.
    context.attempts = 0;
    context.lastAttemptAt = 0;
    await this.tryStreetReroute(this.status, true);
  }

  private async tryStreetReroute(status: RastroxNavigationStatus, manual = false): Promise<void> {
    const context = this.routeContext;
    if (!context?.enabled || !context.profile || this.rerouteInProgress ||
        !status.active || status.paused || (!manual && !status.offRoute) ||
        (!manual && context.attempts >= this.maxStreetRerouteAttempts)) return;
    const latitude = status.currentLatitude;
    const longitude = status.currentLongitude;
    const accuracy = status.gpsAccuracyMeters;
    const fixTime = status.currentFixTimestampMs;
    const fixAge = fixTime === undefined ? Number.POSITIVE_INFINITY : Date.now() - fixTime;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        !Number.isFinite(accuracy) || accuracy! > 15 ||
        !Number.isFinite(fixAge) || fixAge < 0 || fixAge > 45000) {
      this.applyStatus({message: 'Necesito una posición GPS reciente y precisa (hasta 15 m) antes de recalcular.'});
      return;
    }
    if (Date.now() - context.lastAttemptAt < this.streetRerouteCooldownMs) return;

    this.rerouteInProgress = true;
    context.attempts++;
    context.lastAttemptAt = Date.now();
    try {
      const origin = {latitude: latitude!, longitude: longitude!};
      if (this.routeContext !== context || !context.enabled || !this.active || this.paused) return;
      const onStreet = await this.tripPlanning.isEligibleForStreetReroute(origin, context.profile);
      if (this.routeContext !== context || !context.enabled || !this.active || this.paused) return;
      if (!onStreet) {
        this.applyStatus({message: 'No recalculo automáticamente: la posición no está sobre una calle pública confirmada. Se conserva el recorrido original.'});
        return;
      }
      const route = await this.tripPlanning.calculateStreetReroute(origin, context.destination, context.profile);
      if (this.routeContext !== context || !context.enabled || !this.active || this.paused) return;
      const segments = this.toNativeSegments([route.coordinates.map(([lon, lat]) => ({lat, lng: lon}))]);
      if (segments.length === 0) throw new Error('La nueva ruta no tiene suficientes puntos GPS.');
      const accepted = await nativeNavigation.replaceNavigationRoute({segments, turnHints: route.turnHints});
      if (!accepted.accepted) throw new Error('Android no aceptó la ruta alternativa.');
      this.applyStatus({status: 'reroute-requested', message: 'Ruta alternativa de calles calculada. Aplicándola al navegador GPS.'});
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.applyStatus({message: 'No se pudo recalcular por calles. Mantengo el recorrido original. ' + detail});
    } finally {
      this.rerouteInProgress = false;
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
