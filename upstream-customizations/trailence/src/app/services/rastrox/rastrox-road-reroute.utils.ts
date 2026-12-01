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
  if (!eligibleStreetHighways(profile).includes(tags.highway ?? '')) return false;
  if (['no', 'private'].includes((tags.access ?? '').toLowerCase())) return false;
  if (['no', 'private'].includes((tags.vehicle ?? '').toLowerCase())) return false;
  if (profile === 'driving-car' && ['no', 'private'].includes((tags.motor_vehicle ?? '').toLowerCase())) return false;
  if (profile === 'cycling-regular' && ['no', 'private'].includes((tags.bicycle ?? '').toLowerCase())) return false;
  if (profile === 'foot-walking' && ['no', 'private'].includes((tags.foot ?? '').toLowerCase())) return false;
  return true;
}
