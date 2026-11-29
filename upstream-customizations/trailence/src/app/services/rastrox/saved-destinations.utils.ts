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
