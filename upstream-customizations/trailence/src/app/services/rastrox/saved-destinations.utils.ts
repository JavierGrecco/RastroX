import type { FishingSpotDetails, FishingSpotVisit, SavedDestination, SavedDestinationCategory } from './saved-destinations.service';

const DESTINATION_CATEGORIES: readonly SavedDestinationCategory[] = [
  'general', 'waterfall', 'fishing', 'boat-access', 'trailhead', 'viewpoint', 'camp', 'water-source',
  'nature-reserve', 'heritage', 'museum', 'thematic-park', 'camping', 'beach', 'birding-site',
  'mate-point', 'tea-experience', 'geological-site', 'recreation',
];

function safeText(value: unknown, max: number): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim().slice(0, max) : undefined;
}

function safePersonalRating(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5 ? value : undefined;
}

function safeDestinationActivities(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const result = [...new Set(value.filter((v): v is string =>
    typeof v === 'string' && /^[a-z0-9-]{1,60}$/i.test(v.trim())
  ).map(v => v.trim()))].slice(0, 30);
  return result.length ? result : undefined;
}

function safeDestinationGeography(value: unknown): SavedDestination['geography'] | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const source = value as Record<string, unknown>;
  const result = {
    countryCode: safeText(source['countryCode'], 3)?.toUpperCase(),
    countryName: safeText(source['countryName'], 120),
    provinceCode: safeText(source['provinceCode'], 12)?.toUpperCase(),
    provinceName: safeText(source['provinceName'], 120),
    departmentName: safeText(source['departmentName'], 120),
    localityName: safeText(source['localityName'], 120),
    regionName: safeText(source['regionName'], 120),
  };
  return Object.values(result).some(Boolean) ? result : undefined;
}

function safeFishingDetails(value: unknown): FishingSpotDetails | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const details = value as Record<string, unknown>;
  const clean = (candidate: unknown, max: number): string | undefined =>
    typeof candidate === 'string' && candidate.trim().length > 0
      ? candidate.trim().slice(0, max)
      : undefined;
  const result = {
    species: clean(details['species'], 300),
    bait: clean(details['bait'], 300),
    conditions: clean(details['conditions'], 2000),
  };
  return Object.values(result).some(Boolean) ? result : undefined;
}

function safeFishingVisits(value: unknown): FishingSpotVisit[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const visits: FishingSpotVisit[] = [];
  for (const item of value.slice(0, 1000)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const candidate = item as Record<string, unknown>;
    const visitedAt = typeof candidate['visitedAt'] === 'number' && Number.isFinite(candidate['visitedAt']) && candidate['visitedAt'] > 0
      ? candidate['visitedAt'] : undefined;
    if (visitedAt === undefined) continue;
    const clean = (field: unknown, max: number): string | undefined =>
      typeof field === 'string' && field.trim().length > 0 ? field.trim().slice(0, max) : undefined;
    const boundedNumber = (field: unknown, max: number, integerOnly = false): number | undefined =>
      typeof field === 'number' && Number.isFinite(field) && field >= 0 && field <= max &&
      (!integerOnly || Number.isInteger(field)) ? field : undefined;
    visits.push({
      id: typeof candidate['id'] === 'string' && candidate['id'].trim()
        ? candidate['id'].trim().slice(0, 80) : createDestinationId(),
      visitedAt,
      species: clean(candidate['species'], 300),
      bait: clean(candidate['bait'], 300),
      waterLevel: clean(candidate['waterLevel'], 300),
      conditions: clean(candidate['conditions'], 2000),
      catchCount: boundedNumber(candidate['catchCount'], 5000, true),
      largestCatchCm: boundedNumber(candidate['largestCatchCm'], 2000),
      notes: clean(candidate['notes'], 4000),
    });
  }
  return visits.length > 0 ? visits : undefined;
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export function isValidCoordinates(latitude: number, longitude: number): boolean {
  return Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 && latitude <= 90 &&
    longitude >= -180 && longitude <= 180;
}

function toCoordinates(value: string | null | undefined): Coordinates | undefined {
  if (!value) return undefined;
  const match = value.match(/(-?\d{1,2}(?:\.\d+)?)\s*[,;]\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (!match) return undefined;
  const latitude = Number(match[1]);
  const longitude = Number(match[2]);
  return isValidCoordinates(latitude, longitude) ? {latitude, longitude} : undefined;
}

/**
 * Reads coordinates embedded in common Google Maps links, geo: URIs and
 * plain "latitude, longitude" text. Short links without coordinates cannot
 * be resolved offline and deliberately return undefined.
 */
export function parseSharedLocation(value: string): Coordinates | undefined {
  const input = value.trim();
  if (!input) return undefined;

  const patterns = [
    /geo:\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/i,
    /!3d(-?\d{1,2}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/i,
    /@(-?\d{1,2}(?:\.\d+)?),\s*(-?\d{1,3}(?:\.\d+)?)/,
  ];

  for (const pattern of patterns) {
    const match = input.match(pattern);
    if (match) {
      const latitude = Number(match[1]);
      const longitude = Number(match[2]);
      if (isValidCoordinates(latitude, longitude)) return {latitude, longitude};
    }
  }

  try {
    const url = new URL(input);
    for (const key of ['q', 'query', 'destination', 'll', 'center', 'daddr', 'origin']) {
      const candidate = toCoordinates(url.searchParams.get(key));
      if (candidate) return candidate;
    }
  } catch {
    // The input may be plain coordinates rather than a URL.
  }

  return toCoordinates(input);
}

function createDestinationId(): string {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
}

/**
 * Serialize destinations as a standards-based GeoJSON Point FeatureCollection.
 * Coordinates are always written in GeoJSON order: [longitude, latitude].
 */
export function serializeDestinationsGeoJson(destinations: SavedDestination[]): string {
  return JSON.stringify({
    type: 'FeatureCollection',
    name: 'RastroX Saved Destinations',
    features: destinations.map(destination => ({
      type: 'Feature',
      id: destination.id,
      geometry: {
        type: 'Point',
        coordinates: [destination.longitude, destination.latitude],
      },
      properties: {
        name: destination.name,
        description: destination.description,
        createdAt: destination.createdAt,
        updatedAt: destination.updatedAt,
        source: destination.source,
        category: destination.category ?? 'general',
        geography: safeDestinationGeography(destination.geography),
        activities: safeDestinationActivities(destination.activities),
        sourceUrl: safeText(destination.sourceUrl, 2000),
        catalogPlaceId: safeText(destination.catalogPlaceId, 120),
        coordinateAccuracy: destination.coordinateAccuracy,
        coordinateSource: safeText(destination.coordinateSource, 300),
        access: destination.access,
        verification: destination.verification,
        personalRating: safePersonalRating(destination.personalRating),
        personalReview: safeText(destination.personalReview, 4000),
        fishingDetails: destination.category === 'fishing' ? safeFishingDetails(destination.fishingDetails) : undefined,
        fishingVisits: destination.category === 'fishing' ? safeFishingVisits(destination.fishingVisits) : undefined,
      },
    })),
  }, null, 2);
}

/**
 * Parse a GeoJSON FeatureCollection containing Point features.
 * Imported records receive fresh local IDs to avoid overwriting existing
 * destinations. Invalid features reject the whole file rather than silently
 * importing a partial or misleading location list.
 */
export function parseDestinationsGeoJson(text: string): SavedDestination[] {
  if (text.length > 5 * 1024 * 1024) {
    throw new Error('The GeoJSON file exceeds the 5 MiB import limit.');
  }

  let document: any;
  try {
    document = JSON.parse(text);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  if (!document || document.type !== 'FeatureCollection' || !Array.isArray(document.features)) {
    throw new Error('Expected a GeoJSON FeatureCollection.');
  }
  if (document.features.length > 10000) {
    throw new Error('The GeoJSON file contains too many destinations (maximum 10000).');
  }

  const now = Date.now();
  return document.features.map((feature: any, index: number) => {
    if (!feature || feature.type !== 'Feature' ||
        !feature.geometry || feature.geometry.type !== 'Point' ||
        !Array.isArray(feature.geometry.coordinates) ||
        feature.geometry.coordinates.length < 2) {
      throw new Error('Invalid GeoJSON Point feature at position ' + (index + 1) + '.');
    }

    const longitude = feature.geometry.coordinates[0];
    const latitude = feature.geometry.coordinates[1];
    if (typeof latitude !== 'number' || typeof longitude !== 'number' ||
        !isValidCoordinates(latitude, longitude)) {
      throw new Error('Invalid coordinates in GeoJSON feature ' + (index + 1) + '.');
    }

    const properties = feature.properties ?? {};
    const importedName = properties.name ?? properties.Name ?? properties.title ?? properties.Title ?? properties['Place Name'];
    const name = typeof importedName === 'string' ? importedName.trim() : '';
    if (!name || name.length > 120) {
      throw new Error('GeoJSON feature ' + (index + 1) + ' needs a name of 1 to 120 characters.');
    }

    const importedDescription = properties.description ?? properties.Description ?? properties.Note ?? properties.Comment;
    const description = typeof importedDescription === 'string' ? importedDescription : '';
    const category = DESTINATION_CATEGORIES.includes(properties.category)
      ? properties.category as SavedDestinationCategory
      : 'general';
    const geography = safeDestinationGeography(properties.geography);
    const activities = safeDestinationActivities(properties.activities);
    const sourceUrl = safeText(properties.sourceUrl ?? properties['Google Maps URL'] ?? properties.url, 2000);
    const catalogPlaceId = safeText(properties.catalogPlaceId, 120);
    const coordinateAccuracy = properties.coordinateAccuracy === 'site' || properties.coordinateAccuracy === 'approximate'
      ? properties.coordinateAccuracy as SavedDestination['coordinateAccuracy'] : undefined;
    const coordinateSource = safeText(properties.coordinateSource, 300);
    const access = ['public-confirmed', 'check-before-visit', 'private-permission', 'seasonal-or-weather-dependent', 'unknown'].includes(properties.access)
      ? properties.access as SavedDestination['access'] : undefined;
    const verification = ['user', 'official', 'community', 'needs-review'].includes(properties.verification)
      ? properties.verification as SavedDestination['verification'] : undefined;
    const personalRating = safePersonalRating(properties.personalRating);
    const personalReview = safeText(properties.personalReview, 4000);
    const fishingDetails = category === 'fishing' ? safeFishingDetails(properties.fishingDetails) : undefined;
    const fishingVisits = category === 'fishing' ? safeFishingVisits(properties.fishingVisits) : undefined;
    if (description.length > 10000) {
      throw new Error('Description is too long in GeoJSON feature ' + (index + 1) + '.');
    }

    return {
      id: createDestinationId(),
      name,
      description,
      latitude,
      longitude,
      createdAt: now,
      updatedAt: now,
      source: 'import' as const,
      category,
      geography,
      activities,
      sourceUrl,
      catalogPlaceId,
      coordinateAccuracy,
      coordinateSource,
      access,
      verification,
      personalRating,
      personalReview,
      fishingDetails,
      fishingVisits,
    };
  });
}
