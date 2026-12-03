import { ChangeDetectorRef, Component, Injector, ChangeDetectionStrategy } from '@angular/core';
import { AlertController, IonApp, IonRouterOutlet, IonContent, IonMenu } from '@ionic/angular';
import { MenuComponent } from './components/menus/global-menu/menu.component';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, filter, first, firstValueFrom, from, map, of, switchMap, tap, timeout } from 'rxjs';
import { filterDefined } from './utils/rxjs/filter-defined';
import { NetworkService } from './services/network/network.service';
import { I18nService } from './services/i18n/i18n.service';
import { BrowserService } from './services/browser/browser.service';
import { AssetsService } from './services/assets/assets.service';
import { PlatformService } from './services/platform/platform.service';
import { AuthService } from './services/auth/auth.service';
import { QuotaService } from './services/auth/quota.service';
import { RastroxNavigationService, RastroxNavigationStatus } from './services/rastrox/rastrox-navigation.service';
import { getLogger } from './utils/console';

const logger = getLogger('STARTUP');

interface RastroxSavedTraceSummary {
  trail: { owner: string; uuid: string; name: string };
  distanceMeters: number;
  durationSeconds: number;
  movingTimeSeconds: number;
}

logger.info('App loading: main component loaded ', Date.now() - ((globalThis as any)._trailenceStart || 0));

@Component({
    selector: 'app-root',
    templateUrl: 'app.component.html',
    styleUrls: ['app.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [
        IonApp,
        IonMenu,
        IonContent,
        IonRouterOutlet,
        MenuComponent,
        RouterLink,
    ]
})
export class AppComponent {

  loadMenu = false;
  loadMenuContent = false;
  waitingForGps = false;
  traceInProgress?: string;
  navigationStatus?: RastroxNavigationStatus;
  traceRecordingActive = false;
  traceRecordingPaused = false;
  traceFinalizing = false;
  savedTraceSummary?: RastroxSavedTraceSummary;

  i18nLoaded = false;
  waitingForGpsText = '';
  traceInProgressText = '';
  private readonly _ready$ = new BehaviorSubject<boolean>(false);

  constructor(
    private readonly injector: Injector,
  ) {
    logger.info('App loading: main component init ', Date.now() - ((globalThis as any)._trailenceStart || 0));
    // start network service as soon as possible
    injector.get(NetworkService);
    // then I18nService
    const i18n = injector.get(I18nService);
    // init browser
    injector.get(BrowserService);
    // init assets
    injector.get(AssetsService);
    // init platform specificities
    injector.get(PlatformService);
    // init auth and quotas
    const auth = injector.get(AuthService);
    injector.get(QuotaService);
    logger.info('App loading: main services init ', Date.now() - ((globalThis as any)._trailenceStart || 0));

    // Keep the active RastroX navigation session visible across every app module.
    const navigation = injector.get(RastroxNavigationService);
    navigation.status$.subscribe(status => {
      const wasActive = !!this.navigationStatus;
      this.navigationStatus = status.active ? status : undefined;
      if (status.active || wasActive) {
        this.injector.get(ChangeDetectorRef).detectChanges();
      }
    });
    void navigation.refreshStatus();

    // Listen only for completed, successfully saved GPX tracks.
    this._ready$.pipe(
      filter(loaded => loaded),
      first(),
      switchMap(() => from(import('./services/trace-recorder/trace-recorder.service')
        .then(s => this.injector.get(s.TraceRecorderService)))),
    ).subscribe(traceRecorder => {
      traceRecorder.rastroxLastSaved$.subscribe(summary => {
        this.savedTraceSummary = summary;
        this.injector.get(ChangeDetectorRef).detectChanges();
      });
    });

    combineLatest([
      injector.get(Router).events.pipe(
        filter(e => e instanceof NavigationEnd),
        first(),
        switchMap(e => {
          logger.info('App loading: first navigation done ', Date.now() - ((globalThis as any)._trailenceStart || 0));
          if (e.url.startsWith('/link/')) return of(null);
          return auth.auth$.pipe(
            filter(a => a !== undefined),
            first(),
          );
        })
      ),
      i18n.texts$.pipe(
        filter(texts => !!texts),
        tap(texts => {
          this.i18nLoaded = true;
          this.waitingForGpsText = texts.waiting_for_gps;
          this.traceInProgressText = texts.menu.current_trace;
        }),
        first(),
      ),
    ]).subscribe(([a, t]) => {
      logger.info('App loading: auth and i18n loaded ', Date.now() - ((globalThis as any)._trailenceStart || 0));
      const startup = document.getElementById('startup')!;
      startup.style.opacity = '0.75';
      document.getElementById('root')!.style.display = '';
      if (a) {
        this.loadMenu = true;
        combineLatest([
          auth.auth$,
          from(this.loadServices()).pipe(
            timeout(10000),
            catchError(e => {
              logger.error('Error loading services', e);
              return of(true);
            })
          )
        ]).pipe(
          filter(([a, l]) => !a || l),
          first(),
        )
        .subscribe(() => this.ready(startup));
      } else {
        this.ready(startup);
        auth.auth$.pipe(
          filterDefined(),
          first(),
        ).subscribe(() => {
          this.loadMenu = true;
          void this.loadServices();
        });
        setTimeout(() => this.loadServices(), 1000);
      }
      void import('./services/geolocation/geolocation.service')
      .then(module => injector.get(module.GeolocationService).waitingForGps$.subscribe(value => {
        this.waitingForGps = value;
        this.injector.get(ChangeDetectorRef).detectChanges();
      }));
    });
    i18n.texts$.subscribe(texts => {
      this.waitingForGpsText = texts?.waiting_for_gps ?? '';
      this.traceInProgressText = texts?.menu.current_trace ?? '';
    });
    combineLatest([
      this.injector.get(Router).events.pipe(
        filter(e => e instanceof NavigationEnd),
        map(e => e.url)
      ),
      this._ready$.pipe(
        filter(loaded => loaded),
        switchMap(() => from(import('./services/trace-recorder/trace-recorder.service').then(s => this.injector.get(s.TraceRecorderService)))),
        switchMap(t => t.current$)
      ),
    ]).subscribe(([url, trace]) => {
      const wasRecording = this.traceRecordingActive;
      const wasRecordingPaused = this.traceRecordingPaused;
      this.traceRecordingActive = !!trace;
      this.traceRecordingPaused = !!trace?.paused;
      if (trace) this.savedTraceSummary = undefined;
      const newValue = trace ?
        (trace.followingTrailUuid ?
          (url.startsWith('/trail/' + trace.followingTrailOwner! + '/' + trace.followingTrailUuid) ? undefined : '/trail/' + trace.followingTrailOwner! + '/' + trace.followingTrailUuid)
          : (url === '/trail' ? undefined : '/trail')
        ) : undefined;
      if (newValue !== this.traceInProgress ||
          wasRecording !== this.traceRecordingActive ||
          wasRecordingPaused !== this.traceRecordingPaused) {
        this.traceInProgress = newValue;
        this.injector.get(ChangeDetectorRef).detectChanges();
      }
    });
  }

  public pauseLiveNavigation(): void {
    void this.runNavigationAction(async () => {
      const module = await import('./services/trace-recorder/trace-recorder.service');
      const recorder = this.injector.get(module.TraceRecorderService);
      if (recorder.current && !recorder.current.paused) {
        // Pausing the GPX recorder also pauses its paired voice/navigation service.
        recorder.pause();
      } else {
        await this.injector.get(RastroxNavigationService).pause();
      }
    });
  }

  public resumeLiveNavigation(): void {
    void this.runNavigationAction(async () => {
      const module = await import('./services/trace-recorder/trace-recorder.service');
      const recorder = this.injector.get(module.TraceRecorderService);
      if (recorder.current?.paused) {
        // Resuming the GPX recorder restarts its paired voice/navigation service.
        await recorder.resume();
      } else {
        await this.injector.get(RastroxNavigationService).resume();
      }
    });
  }

  public repeatLiveInstruction(): void {
    void this.runNavigationAction(() => this.injector.get(RastroxNavigationService).repeatInstruction());
  }

  public openLiveVoiceSettings(): void {
    void this.runNavigationAction(() => this.injector.get(RastroxNavigationService).openVoiceSettings());
  }

  public stopLiveNavigation(): void {
    // This action intentionally stops only route/voice guidance. The GPX
    // recorder remains active until the separate, explicit save action is used.
    void this.runNavigationAction(() => this.injector.get(RastroxNavigationService).stop());
  }

  public finishLiveRecording(): void {
    void this.runNavigationAction(async () => {
      const module = await import('./services/trace-recorder/trace-recorder.service');
      const recorder = this.injector.get(module.TraceRecorderService);
      if (!recorder.current || this.traceFinalizing) return;

      const texts = this.injector.get(I18nService).texts;
      const alert = await this.injector.get(AlertController).create({
        header: texts.trace_recorder.stop,
        message: texts.trace_recorder.confirm_popup.stop_message,
        buttons: [
          {text: texts.buttons.cancel, role: 'cancel'},
          {text: texts.buttons.confirm, role: 'confirm'},
        ],
      });
      await alert.present();
      const dismissal = await alert.onDidDismiss();
      if (dismissal.role !== 'confirm' || !recorder.current) return;

      this.traceFinalizing = true;
      this.injector.get(ChangeDetectorRef).detectChanges();
      try {
        // TraceRecorderService emits the saved Trail used by the post-save summary.
        await firstValueFrom(recorder.stop(true));
      } finally {
        this.traceFinalizing = false;
        this.injector.get(ChangeDetectorRef).detectChanges();
      }
    });
  }

  public dismissSavedTraceSummary(): void {
    this.savedTraceSummary = undefined;
  }

  public get savedTraceDistanceText(): string {
    const meters = Math.max(0, this.savedTraceSummary?.distanceMeters ?? 0);
    return meters < 1000
      ? Math.round(meters) + ' m'
      : (meters / 1000).toFixed(2).replace('.', ',') + ' km';
  }

  public get savedTraceDurationText(): string {
    return this.formatSavedTraceDuration(this.savedTraceSummary?.durationSeconds ?? 0);
  }

  public get savedTraceMovingTimeText(): string {
    return this.formatSavedTraceDuration(this.savedTraceSummary?.movingTimeSeconds ?? 0);
  }

  public get savedTraceAverageSpeedText(): string {
    const summary = this.savedTraceSummary;
    if (!summary || summary.distanceMeters <= 0 || summary.movingTimeSeconds <= 0) return '—';
    return (summary.distanceMeters / summary.movingTimeSeconds * 3.6).toFixed(1).replace('.', ',') + ' km/h';
  }

  private formatSavedTraceDuration(value: number): string {
    if (!Number.isFinite(value) || value <= 0) return '—';
    const total = Math.round(value);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    const two = (part: number) => String(part).padStart(2, '0');
    return hours > 0
      ? hours + ':' + two(minutes) + ':' + two(seconds)
      : two(minutes) + ':' + two(seconds);
  }

  public get navigationProgressPercent(): number {
    return Math.max(0, Math.min(100, Math.round((this.navigationStatus?.progress ?? 0) * 100)));
  }

  public get navigationRemainingText(): string {
    const meters = this.navigationStatus?.distanceRemainingMeters ?? 0;
    if (!meters) return '';
    return meters >= 1000
      ? (meters / 1000).toFixed(1).replace('.', ',') + ' km restantes'
      : Math.round(meters) + ' m restantes';
  }

  public get navigationStatusLabel(): string {
    const status = this.navigationStatus;
    if (!status) return '';
    if (status.paused) return 'Pausada';
    if (status.arrived) return 'Destino alcanzado';
    if (status.offRoute) return 'Posible desvío';
    if (status.status === 'gps-disabled') return 'Revisar GPS';
    if (status.status === 'gps-low-accuracy') return 'Buscando precisión';
    if (status.status === 'gps-waiting' || status.status === 'starting') return 'Buscando GPS';
    if (status.status === 'waiting-route-start') return 'Acercate al inicio';
    if (status.status === 'error') return 'Atención requerida';
    return 'Activa';
  }

  public get navigationGpsNeedsAttention(): boolean {
    const status = this.navigationStatus;
    return !!status && (
      !status.paused && (
        !status.currentFixTimestampMs ||
        status.status === 'gps-disabled' ||
        status.status === 'gps-low-accuracy' ||
        status.status === 'gps-waiting' ||
        status.status === 'starting' ||
        status.status === 'error'
      )
    );
  }

  public get navigationGpsStatusText(): string {
    const status = this.navigationStatus;
    if (!status) return 'GPS no disponible';
    if (status.paused) return 'GPS en pausa';
    if (status.status === 'gps-disabled') return 'GPS desactivado';
    if (status.status === 'gps-low-accuracy') return 'Precisión insuficiente · buscando mejor señal';
    if (status.status === 'gps-waiting' || status.status === 'starting' || !status.currentFixTimestampMs) {
      return 'Esperando posición GPS';
    }
    const accuracy = status.gpsAccuracyMeters;
    if (accuracy !== undefined && Number.isFinite(accuracy) && accuracy >= 0 && accuracy <= 60) {
      return 'GPS · precisión ±' + Math.round(accuracy) + ' m';
    }
    return 'GPS activo';
  }

  public get navigationCueText(): string {
    const status = this.navigationStatus;
    if (!status) return 'Esperando señal GPS…';
    if (status.offRoute || status.arrived) {
      return status.instruction || status.message || 'Seguí las indicaciones con precaución.';
    }
    const contextual = status.status === 'waiting-route-start' ||
      status.status === 'gps-disabled' ||
      status.status === 'gps-low-accuracy' ||
      status.status === 'gps-waiting' ||
      status.status === 'error' ||
      status.paused;
    return (contextual ? status.message : status.instruction) ||
      status.instruction || status.message || 'Esperando señal GPS…';
  }

  public get navigationAlertText(): string {
    const status = this.navigationStatus;
    if (!status) return '';
    if (status.arrived) return status.instruction || status.message;
    return status.message || status.instruction;
  }

  public get navigationDistanceCoveredText(): string {
    const meters = Math.max(0, this.navigationStatus?.distanceCoveredMeters ?? 0);
    return meters < 1000
      ? Math.round(meters) + ' m'
      : (meters / 1000).toFixed(2).replace('.', ',') + ' km';
  }

  public get navigationSpeedText(): string {
    const status = this.navigationStatus;
    if (!status || status.paused) return '—';
    return this.formatActivitySpeed(status.currentSpeedMetersPerSecond, status.activityType);
  }

  public get navigationAverageSpeedText(): string {
    const status = this.navigationStatus;
    if (!status || !Number.isFinite(status.movingTimeSeconds) || status.movingTimeSeconds <= 0) return '—';
    return this.formatActivitySpeed(status.averageSpeedMetersPerSecond, status.activityType);
  }

  public get navigationCurrentMetricLabel(): string {
    return this.navigationStatus?.activityType === 'walking' ? 'Ritmo actual' : 'Velocidad actual';
  }

  public get navigationAverageMetricLabel(): string {
    return this.navigationStatus?.activityType === 'walking' ? 'Ritmo promedio' : 'Velocidad promedio';
  }

  private formatActivitySpeed(speed: number, activityType: RastroxNavigationStatus['activityType']): string {
    if (!Number.isFinite(speed) || speed <= 0.2) return '—';
    if (activityType === 'walking') {
      const secondsPerKm = Math.round(1000 / speed);
      return Math.floor(secondsPerKm / 60) + ':' +
        String(secondsPerKm % 60).padStart(2, '0') + ' min/km';
    }
    if (activityType === 'kayak') {
      return (speed * 1.943844).toFixed(1).replace('.', ',') + ' nudos';
    }
    return (speed * 3.6).toFixed(1).replace('.', ',') + ' km/h';
  }

  public get navigationMovingTimeText(): string {
    const seconds = Math.max(0, Math.floor(this.navigationStatus?.movingTimeSeconds ?? 0));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;
    const two = (value: number) => String(value).padStart(2, '0');
    return hours > 0
      ? hours + ':' + two(minutes) + ':' + two(remainder)
      : two(minutes) + ':' + two(remainder);
  }

  private async runNavigationAction(action: () => Promise<void>): Promise<void> {
    try {
      await action();
    } catch (error) {
      logger.warn('No se pudo ejecutar el control de navegación RastroX.', error);
    }
  }

  private loadServices(): Promise<any> {
    return import('./services/database/all')
    .then(all => all.all(this.injector))
    .then(loaded$ => loaded$.subscribe(() => {
      if (!this._ready$.value) this._ready$.next(true);
    }));
  }

  private ready(startup: HTMLElement): void {
    if (!document.documentElement.classList.contains('ion-ce')) {
      setTimeout(() => this.ready(startup), 10);
      return;
    }
    logger.info('-- Starting app: ready in ' + (Date.now() - (globalThis as any)._trailenceStart) + 'ms. --------------------------------');
    const startupContent = document.getElementById('startup-content');
    startupContent?.remove();
    startup.style.opacity = '0';
    setTimeout(() => startup.remove(), 500);
    this.loadMenuContent = true;
  }
}
