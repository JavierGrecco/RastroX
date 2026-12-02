import { RastroxOfflineReadinessService } from './rastrox-offline-readiness.service';

describe('RastroxOfflineReadinessService', () => {

  const route = [[-55.1, -27.5], [-55.0, -27.4]] as [number, number][];

  function createService(options?: {
    missingTiles?: boolean;
    voiceInstalled?: boolean;
    voiceRequiresNetwork?: boolean;
    routeCovered?: boolean;
  }): RastroxOfflineReadinessService {
    const offlineMaps = {
      getTilesToDownload: jasmine.createSpy('getTilesToDownload').and.callFake(
        async () => options?.missingTiles ? [{x: 1, y: 1}] : [],
      ),
    };
    const layers = {
      layers: [{name: 'osm', displayName: 'OpenStreetMap', minZoom: 0, maxZoom: 19}],
      getDefaultLayer: () => 'osm',
    };
    const brouter = {
      getStatus: async () => ({
        ready: true,
        segmentsInstalled: 4,
        profiles: ['trekking', 'gravel'],
        regions: [{
          id: 'misiones',
          name: 'Misiones',
          west: options?.routeCovered === false ? -54.9 : -56,
          south: -28.5,
          east: -53.5,
          north: -25.5,
          segmentsInstalled: 4,
          dataDate: '2026-11-30',
          attribution: 'OpenStreetMap',
        }],
      }),
    };
    const tts = {
      getVoices: async () => ({
        selectedVoice: 'daniela-ar',
        voices: [{
          id: 'daniela-ar',
          name: 'Daniela',
          locale: 'es-AR',
          installed: options?.voiceInstalled !== false,
          requiresNetwork: options?.voiceRequiresNetwork ?? false,
          source: 'rastrox' as const,
        }],
      }),
    };
    return new RastroxOfflineReadinessService(
      offlineMaps as any,
      layers as any,
      brouter as any,
      tts as any,
    );
  }

  it('reports ready only when the saved track, map tiles and offline voice are present', async () => {
    const report = await createService().inspectRoute(route, 'osm', true);
    expect(report.map.ready).toBeTrue();
    expect(report.voice.ready).toBeTrue();
    expect(report.route.saved).toBeTrue();
    expect(report.readyToNavigateOffline).toBeTrue();
  });

  it('does not certify a route when the track has not been saved to the local library', async () => {
    const report = await createService().inspectRoute(route, 'osm', false);
    expect(report.map.ready).toBeTrue();
    expect(report.voice.ready).toBeTrue();
    expect(report.readyToNavigateOffline).toBeFalse();
  });

  it('reports missing cached map tiles as a blocker', async () => {
    const report = await createService({missingTiles: true}).inspectRoute(route, 'osm', true);
    expect(report.map.ready).toBeFalse();
    expect(report.map.zooms.every(item => item.missingTiles > 0)).toBeTrue();
    expect(report.readyToNavigateOffline).toBeFalse();
  });

  it('rejects a selected voice that requires a network connection', async () => {
    const report = await createService({voiceRequiresNetwork: true}).inspectRoute(route, 'osm', true);
    expect(report.voice.ready).toBeFalse();
    expect(report.readyToNavigateOffline).toBeFalse();
  });

  it('does not require BRouter coverage to follow an already saved route', async () => {
    const report = await createService({routeCovered: false}).inspectRoute(route, 'osm', true);
    expect(report.router.coversRoute).toBeFalse();
    expect(report.readyToNavigateOffline).toBeTrue();
  });

});
