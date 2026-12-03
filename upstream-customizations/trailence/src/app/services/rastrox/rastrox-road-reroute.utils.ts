export type RastroxStreetRerouteProfile = 'driving-car' | 'cycling-regular' | 'foot-walking';

/**
 * openrouteservice waytype ids:
 * 1 state road, 2 road, 3 street, 4 path, 5 track, 6 cycleway,
 * 7 footway/pedestrian, 8 steps, 9 ferry, 10 construction.
 *
 * RastroX deliberately allows only road/street types. A cycleway is additionally
 * accepted for cycling. Unknown, path, track, footway, steps and ferry segments
 * fail closed so a trail or off-road route is never silently converted.
 */
const ALLOWED_WAYTYPES: Record<RastroxStreetRerouteProfile, ReadonlySet<number>> = {
  'driving-car': new Set([1, 2, 3]),
  'cycling-regular': new Set([1, 2, 3, 6]),
  'foot-walking': new Set([1, 2, 3]),
};

export function isStreetOnlyReroute(
  profile: RastroxStreetRerouteProfile,
  values: unknown,
): boolean {
  if (!Array.isArray(values) || values.length === 0) return false;
  const allowed = ALLOWED_WAYTYPES[profile];
  return values.every((entry: unknown) => {
    if (!Array.isArray(entry) || entry.length !== 3) return false;
    const from = Number(entry[0]);
    const to = Number(entry[1]);
    const waytype = Number(entry[2]);
    return Number.isInteger(from) && from >= 0 &&
      Number.isInteger(to) && to >= from &&
      Number.isInteger(waytype) && allowed.has(waytype);
  });
}

export function eligibleStreetHighways(profile: RastroxStreetRerouteProfile): readonly string[] {
  const common = [
    'motorway', 'motorway_link', 'trunk', 'trunk_link',
    'primary', 'primary_link', 'secondary', 'secondary_link',
    'tertiary', 'tertiary_link', 'unclassified', 'residential',
    'living_street', 'service', 'road',
  ];
  return profile === 'cycling-regular' ? [...common, 'cycleway'] : common;
}

export function hasPublicRerouteAccess(tags: Record<string, string>, profile: RastroxStreetRerouteProfile): boolean {
  if (!eligibleStreetHighways(profile).includes(tags['highway'] ?? '')) return false;
  if (['no', 'private'].includes((tags['access'] ?? '').toLowerCase())) return false;
  if (['no', 'private'].includes((tags['vehicle'] ?? '').toLowerCase())) return false;
  if (profile === 'driving-car' && ['no', 'private'].includes((tags['motor_vehicle'] ?? '').toLowerCase())) return false;
  if (profile === 'cycling-regular' && ['no', 'private'].includes((tags['bicycle'] ?? '').toLowerCase())) return false;
  if (profile === 'foot-walking' && ['no', 'private'].includes((tags['foot'] ?? '').toLowerCase())) return false;
  return true;
}

export interface RastroxOsmWay {
  tags?: Record<string, string>;
  geometry?: {lat: number; lon: number}[];
}

function distancePointToSegmentMeters(
  latitude: number,
  longitude: number,
  a: {lat: number; lon: number},
  b: {lat: number; lon: number},
): number {
  const radians = latitude * Math.PI / 180;
  const xScale = 111320 * Math.max(0.01, Math.cos(radians));
  const yScale = 110574;
  const ax = (a.lon - longitude) * xScale;
  const ay = (a.lat - latitude) * yScale;
  const bx = (b.lon - longitude) * xScale;
  const by = (b.lat - latitude) * yScale;
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const projection = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengthSquared));
  return Math.hypot(ax + projection * dx, ay + projection * dy);
}

export function distanceToOsmWayMeters(
  latitude: number,
  longitude: number,
  geometry: RastroxOsmWay['geometry'],
): number {
  if (!Array.isArray(geometry) || geometry.length < 2) return Number.POSITIVE_INFINITY;
  let nearest = Number.POSITIVE_INFINITY;
  for (let index = 1; index < geometry.length; index++) {
    const a = geometry[index - 1];
    const b = geometry[index];
    if (!a || !b || !Number.isFinite(a.lat) || !Number.isFinite(a.lon) ||
        !Number.isFinite(b.lat) || !Number.isFinite(b.lon) ||
        Math.abs(a.lat) > 90 || Math.abs(b.lat) > 90 ||
        Math.abs(a.lon) > 180 || Math.abs(b.lon) > 180) continue;
    nearest = Math.min(nearest, distancePointToSegmentMeters(latitude, longitude, a, b));
  }
  return nearest;
}

/**
 * Fail closed unless the nearest mapped highway is a public street compatible
 * with the selected travel mode. This prevents a nearby parallel street from
 * making a footpath/track look like a street for rerouting purposes.
 */
export function isNearestPublicStreet(
  latitude: number,
  longitude: number,
  profile: RastroxStreetRerouteProfile,
  ways: unknown,
  maximumDistanceMeters = 15,
): boolean {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 || Math.abs(longitude) > 180 ||
      !Array.isArray(ways) || ways.length === 0) return false;
  const ranked = ways.map((value: unknown) => {
    const way = value as RastroxOsmWay | null;
    if (!way || typeof way !== 'object') return null;
    const distance = distanceToOsmWayMeters(latitude, longitude, way.geometry);
    if (!Number.isFinite(distance)) return null;
    return {distance, eligible: hasPublicRerouteAccess(way.tags ?? {}, profile)};
  }).filter((value): value is {distance: number; eligible: boolean} => value !== null)
    .sort((a, b) => a.distance - b.distance);
  const nearest = ranked[0];
  return !!nearest && nearest.eligible && nearest.distance <= maximumDistanceMeters;
}

/** Translate OpenRouteService instruction-type numbers to the native RastroX cue codes. */
export function mapOpenRouteServiceTurnType(value: unknown): string | undefined {
  if (typeof value !== 'number' || !Number.isInteger(value)) return undefined;
  const commands: Record<number, string> = {
    0: 'TL',
    1: 'TR',
    2: 'TSHL',
    3: 'TSHR',
    4: 'TSLL',
    5: 'TSLR',
    // ORS type 6 is a straight continuation, not a turn cue.
    // Type 7 enters the roundabout and carries its exit number. Type 8 exits
    // the same roundabout, so emitting RNDB again would announce that exit twice.
    7: 'RNDB',
    9: 'TU',
    12: 'KL',
    13: 'KR',
  };
  return commands[value];
}
