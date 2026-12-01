import { TrailActivity } from '@trailence/model/dto/trail-activity';

export interface BRouterGpxMetadata {
  name: string;
  description: string;
  activity: TrailActivity;
}

interface GeoJsonLineString {
  type: 'LineString';
  coordinates: unknown[];
}

function escapeXml(value: string): string {
  return value.replace(/[<>&"']/g, character => {
    switch (character) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '"': return '&quot;';
      default: return '&apos;';
    }
  });
}

/**
 * Converts BRouter's GeoJSON route to a standard GPX 1.1 document.
 * Coordinates follow GeoJSON order [longitude, latitude, elevation?].
 * Elevation is kept in meters; estimated routing time is deliberately not
 * written as a real activity timestamp.
 */
export function convertBRouterGeoJsonToGpx(
  geoJsonText: string,
  metadata: BRouterGpxMetadata,
): ArrayBuffer {
  if (typeof geoJsonText !== 'string' || geoJsonText.length === 0 || geoJsonText.length > 20 * 1024 * 1024) {
    throw new Error('El resultado GeoJSON de BRouter está vacío o supera el límite de 20 MiB.');
  }

  let document: any;
  try {
    document = JSON.parse(geoJsonText);
  } catch {
    throw new Error('BRouter devolvió un GeoJSON inválido.');
  }

  if (!document || document.type !== 'FeatureCollection' || !Array.isArray(document.features)) {
    throw new Error('Se esperaba una FeatureCollection GeoJSON.');
  }

  const feature = document.features.find((candidate: any) =>
    candidate && candidate.type === 'Feature' &&
    candidate.geometry && candidate.geometry.type === 'LineString',
  );
  const geometry = feature?.geometry as GeoJsonLineString | undefined;
  if (!geometry || !Array.isArray(geometry.coordinates) ||
      geometry.coordinates.length < 2 || geometry.coordinates.length > 250000) {
    throw new Error('La ruta BRouter no contiene una línea válida de al menos dos puntos.');
  }

  const points = geometry.coordinates.map((value, index) => {
    if (!Array.isArray(value) || value.length < 2 ||
        typeof value[0] !== 'number' || !Number.isFinite(value[0]) ||
        typeof value[1] !== 'number' || !Number.isFinite(value[1])) {
      throw new Error('Coordenadas inválidas en el punto ' + (index + 1) + ' de la ruta.');
    }
    const longitude = value[0] as number;
    const latitude = value[1] as number;
    if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90) {
      throw new Error('Coordenadas fuera de rango en el punto ' + (index + 1) + ' de la ruta.');
    }
    const elevation = typeof value[2] === 'number' && Number.isFinite(value[2]) ? value[2] as number : undefined;
    return {longitude, latitude, elevation};
  });

  const name = metadata.name.trim().slice(0, 120) || 'Ruta calculada con BRouter';
  const description = metadata.description.trim().slice(0, 4000);
  const trackPoints = points.map(point => {
    const elevation = point.elevation === undefined ? '' : '<ele>' + point.elevation + '</ele>';
    return '<trkpt lat="' + point.latitude + '" lon="' + point.longitude + '">' +
      elevation + '</trkpt>';
  }).join('');

  const xml =
    '<?xml version="1.0" encoding="UTF-8" standalone="no" ?>' +
    '<gpx version="1.1" creator="RastroX BRouter" ' +
    'xmlns="http://www.topografix.com/GPX/1/1" ' +
    'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" ' +
    'xmlns:ext="https://trailence.org/schemas/gpx_extension/1" ' +
    'xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">' +
    '<metadata><name>' + escapeXml(name) + '</name>' +
    '<desc>' + escapeXml(description) + '</desc>' +
    '<extensions><ext:activity>' + escapeXml(metadata.activity) + '</ext:activity></extensions>' +
    '</metadata>' +
    '<trk><name>' + escapeXml(name) + '</name>' +
    '<desc>' + escapeXml(description) + '</desc>' +
    '<trkseg>' + trackPoints + '</trkseg></trk></gpx>';

  const bytes = new TextEncoder().encode(xml);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}
