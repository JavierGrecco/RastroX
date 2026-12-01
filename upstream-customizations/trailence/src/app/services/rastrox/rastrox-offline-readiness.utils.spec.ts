import {
  buildRouteTileRequirements,
  findRegionCoveringRoute,
  getUsableOfflineVoice,
  sampleRouteCoordinates,
  toWebMercatorTile,
} from './rastrox-offline-readiness.utils';

describe('Rastrox offline readiness utilities', () => {

  it('converts equatorial coordinates to the expected Web Mercator tile', () => {
    expect(toWebMercatorTile([0, 0], 1)).toEqual({x: 1, y: 1});
    expect(toWebMercatorTile([-180, 85.05112878], 1)).toEqual({x: 0, y: 0});
    expect(toWebMercatorTile([180, -85.05112878], 1)).toEqual({x: 1, y: 1});
  });

  it('samples a route so no generated interval exceeds the requested spacing', () => {
    const result = sampleRouteCoordinates([[0, 0], [0.003, 0]], 100);
    expect(result.truncated).toBeFalse();
    expect(result.distanceMeters).toBeGreaterThan(300);
    expect(result.coordinates.length).toBeGreaterThan(3);
    for (let index = 1; index < result.coordinates.length; index++) {
      const previous = result.coordinates[index - 1];
      const current = result.coordinates[index];
      expect(current[0] - previous[0]).toBeLessThan(0.0011);
    }
  });

  it('deduplicates route tiles at each requested zoom', () => {
    const result = buildRouteTileRequirements(
      [[0, 0], [0.001, 0], [0.002, 0]],
      [12, 14, 16],
      50,
    );
    expect(result.requirements.map(item => item.zoom)).toEqual([12, 14, 16]);
    expect(result.requirements.every(item => item.tiles.length >= 1)).toBeTrue();
    for (const requirement of result.requirements) {
      const unique = new Set(requirement.tiles.map(tile => tile.x + '_' + tile.y));
      expect(unique.size).toBe(requirement.tiles.length);
    }
  });

  it('marks long routes as truncated instead of silently certifying partial coverage', () => {
    const result = sampleRouteCoordinates([[0, 0], [1, 0]], 1, 10);
    expect(result.truncated).toBeTrue();
    expect(result.coordinates.length).toBe(10);
  });

  it('finds only a single installed BRouter region that covers the full sampled route', () => {
    const regions = [{
      id: 'misiones',
      name: 'Misiones',
      west: -56,
      south: -28,
      east: -53,
      north: -25,
      segmentsInstalled: 12,
    }];
    expect(findRegionCoveringRoute([[-55, -27], [-54, -26]], regions)?.id).toBe('misiones');
    expect(findRegionCoveringRoute([[-55, -27], [-52, -26]], regions)).toBeUndefined();
  });

  it('accepts only an installed, offline Latin-American Spanish voice', () => {
    const voices = [
      {id: 'daniela', name: 'Daniela', locale: 'es-AR', installed: true, requiresNetwork: false, source: 'rastrox' as const},
      {id: 'online', name: 'Online', locale: 'es-MX', installed: true, requiresNetwork: true, source: 'android' as const},
      {id: 'spain', name: 'España', locale: 'es-ES', installed: true, requiresNetwork: false, source: 'android' as const},
      {id: 'latin', name: 'Latina', locale: 'es-CO', installed: true, requiresNetwork: false, source: 'android' as const},
    ];
    expect(getUsableOfflineVoice(voices, 'daniela')?.name).toBe('Daniela');
    expect(getUsableOfflineVoice(voices, 'online')).toBeUndefined();
    expect(getUsableOfflineVoice(voices, 'spain')).toBeUndefined();
    expect(getUsableOfflineVoice(voices, 'latin')?.name).toBe('Latina');
    expect(getUsableOfflineVoice(voices, 'missing')).toBeUndefined();
  });

  it('rejects invalid coordinates and unsupported zooms', () => {
    expect(() => sampleRouteCoordinates([[0, 0], [181, 0]])).toThrowError(/coordenadas geográficas inválidas/i);
    expect(() => sampleRouteCoordinates([[0, 0], [0, 0]])).toThrowError(/longitud suficiente/i);
    expect(() => toWebMercatorTile([0, 0], 25)).toThrowError(/zoom/i);
  });

});
