export type RastroxRouteCoordinate = readonly [longitude: number, latitude: number];

export interface RastroxTilePoint {
  x: number;
  y: number;
}

export interface RastroxTileRequirement {
  zoom: number;
  tiles: RastroxTilePoint[];
}

export interface RastroxRouteSampling {
  coordinates: RastroxRouteCoordinate[];
  distanceMeters: number;
  truncated: boolean;
}

export interface RastroxRouterRegionBounds {
  id: string;
  name: string;
  west: number;
  south: number;
  east: number;
  north: number;
  segmentsInstalled: number;
}

export interface RastroxOfflineVoiceCandidate {
  id: string;
  name: string;
  locale: string;
  installed: boolean;
  requiresNetwork: boolean;
  source: 'rastrox' | 'android';
}

const EARTH_RADIUS_METERS = 6371008.8;
const MAX_MERCATOR_LATITUDE = 85.05112878;
const LATIN_AMERICAN_SPANISH_REGIONS = new Set([
  '419', 'AR', 'MX', 'CO', 'US', 'CL', 'PE', 'UY', 'PY', 'EC', 'BO',
  'CR', 'PA', 'GT', 'DO', 'SV', 'HN', 'NI', 'VE', 'CU',
]);

export function haversineDistanceMeters(
  a: RastroxRouteCoordinate,
  b: RastroxRouteCoordinate,
): number {
  const toRadians = (degrees: number) => degrees * Math.PI / 180;
  const latitudeDelta = toRadians(b[1] - a[1]);
  const longitudeDelta = toRadians(b[0] - a[0]);
  const latitudeA = toRadians(a[1]);
  const latitudeB = toRadians(b[1]);
  const h = Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(latitudeA) * Math.cos(latitudeB) * Math.sin(longitudeDelta / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function sampleRouteCoordinates(
  coordinates: readonly RastroxRouteCoordinate[],
  spacingMeters = 100,
  maxSamples = 25000,
): RastroxRouteSampling {
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    throw new Error('El recorrido necesita al menos dos coordenadas para comprobar la cobertura.');
  }
  if (!Number.isFinite(spacingMeters) || spacingMeters <= 0 ||
      !Number.isInteger(maxSamples) || maxSamples < 2) {
    throw new Error('Los parámetros de muestreo del recorrido no son válidos.');
  }

  for (const point of coordinates) {
    if (!Array.isArray(point) || point.length < 2 ||
        !Number.isFinite(point[0]) || !Number.isFinite(point[1]) ||
        point[0] < -180 || point[0] > 180 || point[1] < -90 || point[1] > 90) {
      throw new Error('El recorrido contiene coordenadas geográficas inválidas.');
    }
  }

  const sampled: RastroxRouteCoordinate[] = [[coordinates[0][0], coordinates[0][1]]];
  let distanceMeters = 0;
  let truncated = false;

  for (let index = 1; index < coordinates.length; index++) {
    const start = coordinates[index - 1];
    const end = coordinates[index];
    const segmentMeters = haversineDistanceMeters(start, end);
    distanceMeters += segmentMeters;
    if (segmentMeters < 0.01) continue;

    const steps = Math.max(1, Math.ceil(segmentMeters / spacingMeters));
    for (let step = 1; step <= steps; step++) {
      if (sampled.length >= maxSamples) {
        truncated = true;
        return {coordinates: sampled, distanceMeters, truncated};
      }
      const fraction = step / steps;
      sampled.push([
        start[0] + (end[0] - start[0]) * fraction,
        start[1] + (end[1] - start[1]) * fraction,
      ]);
    }
  }

  if (distanceMeters < 0.5) {
    throw new Error('El recorrido no tiene una longitud suficiente para comprobar su cobertura.');
  }
  return {coordinates: sampled, distanceMeters, truncated};
}

export function toWebMercatorTile(
  coordinate: RastroxRouteCoordinate,
  zoom: number,
): RastroxTilePoint {
  if (!Number.isInteger(zoom) || zoom < 0 || zoom > 24) {
    throw new Error('El nivel de zoom debe estar entre 0 y 24.');
  }
  const [longitude, rawLatitude] = coordinate;
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180 ||
      !Number.isFinite(rawLatitude) || rawLatitude < -90 || rawLatitude > 90) {
    throw new Error('La coordenada no es válida para convertirla a una tesela.');
  }

  const latitude = Math.max(-MAX_MERCATOR_LATITUDE, Math.min(MAX_MERCATOR_LATITUDE, rawLatitude));
  const matrixSize = 2 ** zoom;
  const x = Math.floor((longitude + 180) / 360 * matrixSize);
  const latitudeRadians = latitude * Math.PI / 180;
  const y = Math.floor(
    (1 - Math.asinh(Math.tan(latitudeRadians)) / Math.PI) / 2 * matrixSize,
  );

  return {
    x: Math.max(0, Math.min(matrixSize - 1, x)),
    y: Math.max(0, Math.min(matrixSize - 1, y)),
  };
}

export function buildRouteTileRequirements(
  coordinates: readonly RastroxRouteCoordinate[],
  zoomLevels: readonly number[],
  spacingMeters = 100,
  maxSamples = 25000,
): RastroxRouteSampling & {requirements: RastroxTileRequirement[]} {
  const sampling = sampleRouteCoordinates(coordinates, spacingMeters, maxSamples);
  const requirements = [...new Set(zoomLevels)]
    .filter(zoom => Number.isInteger(zoom) && zoom >= 0 && zoom <= 24)
    .sort((a, b) => a - b)
    .map(zoom => {
      const tiles = new Map<string, RastroxTilePoint>();
      for (const coordinate of sampling.coordinates) {
        const tile = toWebMercatorTile(coordinate, zoom);
        tiles.set(tile.x + '_' + tile.y, tile);
      }
      return {zoom, tiles: [...tiles.values()]};
    });

  if (requirements.length === 0) {
    throw new Error('No hay niveles de zoom compatibles para revisar la cartografía.');
  }

  return {...sampling, requirements};
}

export function findRegionCoveringRoute(
  coordinates: readonly RastroxRouteCoordinate[],
  regions: readonly RastroxRouterRegionBounds[],
  spacingMeters = 100,
): RastroxRouterRegionBounds | undefined {
  if (!regions.length) return undefined;
  const sampling = sampleRouteCoordinates(coordinates, spacingMeters);
  if (sampling.truncated) return undefined;
  const samples = sampling.coordinates;
  return regions.find(region =>
    Number.isFinite(region.west) && Number.isFinite(region.south) &&
    Number.isFinite(region.east) && Number.isFinite(region.north) &&
    region.segmentsInstalled > 0 &&
    samples.every(([longitude, latitude]) =>
      longitude >= region.west && longitude <= region.east &&
      latitude >= region.south && latitude <= region.north
    )
  );
}

export function getUsableOfflineVoice(
  voices: readonly RastroxOfflineVoiceCandidate[],
  selectedVoiceId: string,
): RastroxOfflineVoiceCandidate | undefined {
  const voice = voices.find(item => item.id === selectedVoiceId);
  if (!voice || !voice.installed || voice.requiresNetwork) return undefined;

  if (voice.source === 'android') {
    const normalizedLocale = voice.locale.trim().replace('_', '-').split('-');
    const language = normalizedLocale[0]?.toLowerCase();
    const region = normalizedLocale[1]?.toUpperCase();
    if (language !== 'es' || !LATIN_AMERICAN_SPANISH_REGIONS.has(region)) return undefined;
  }

  return voice;
}
