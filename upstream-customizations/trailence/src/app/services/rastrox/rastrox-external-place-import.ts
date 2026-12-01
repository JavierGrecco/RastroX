import type { SavedDestination } from './saved-destinations.service';
import { isValidCoordinates } from './saved-destinations.utils';

const MAX_TEXT_LENGTH = 5 * 1024 * 1024;
const MAX_PLACES = 10000;

function createImportedId(index: number): string {
  return 'external-' + Date.now().toString(36) + '-' + index.toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function directText(parent: Element, name: string): string | undefined {
  for (const child of Array.from(parent.children)) {
    if (child.localName.toLowerCase() === name.toLowerCase()) {
      const value = child.textContent?.trim();
      if (value) return value;
    }
  }
  return undefined;
}

function destination(
  index: number,
  name: string | undefined,
  description: string | undefined,
  latitude: number,
  longitude: number,
): SavedDestination {
  const cleanName = (name ?? '').trim().slice(0, 120) || 'Punto importado ' + (index + 1);
  return {
    id: createImportedId(index),
    name: cleanName,
    description: (description ?? '').trim().slice(0, 10000),
    latitude,
    longitude,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    source: 'import',
    category: 'general',
    access: 'unknown',
    verification: 'user',
  };
}

function parseXml(text: string, rootName: string): Document {
  if (text.length > MAX_TEXT_LENGTH) throw new Error('El archivo supera el límite de 5 MiB.');
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(text)) {
    throw new Error('El archivo contiene declaraciones XML no permitidas.');
  }
  const document = new DOMParser().parseFromString(text, 'application/xml');
  if (document.querySelector('parsererror') || document.doctype) {
    throw new Error('El archivo XML no es válido.');
  }
  if (document.documentElement?.localName.toLowerCase() !== rootName) {
    throw new Error('El archivo no es un documento ' + rootName.toUpperCase() + ' válido.');
  }
  return document;
}

/** Import only named GPS waypoints from a user-selected GPX file, not track points. */
export function parseGpxDestinationWaypoints(text: string): SavedDestination[] {
  const document = parseXml(text, 'gpx');
  const waypoints = Array.from(document.getElementsByTagName('*'))
    .filter(element => element.localName.toLowerCase() === 'wpt');
  if (waypoints.length > MAX_PLACES) throw new Error('El archivo contiene más de 10000 puntos.');
  if (waypoints.length === 0) throw new Error('El GPX no contiene waypoints. Los puntos del track no se importan como lugares.');

  return waypoints.map((waypoint, index) => {
    const latitude = Number(waypoint.getAttribute('lat'));
    const longitude = Number(waypoint.getAttribute('lon'));
    if (!isValidCoordinates(latitude, longitude)) {
      throw new Error('Coordenadas inválidas en el waypoint ' + (index + 1) + '.');
    }
    return destination(
      index,
      directText(waypoint, 'name'),
      directText(waypoint, 'desc') ?? directText(waypoint, 'cmt'),
      latitude,
      longitude,
    );
  });
}

/** Import only Point placemarks from user-selected KML; lines/polygons are not POIs. */
export function parseKmlDestinationPoints(text: string): SavedDestination[] {
  const document = parseXml(text, 'kml');
  const placemarks = Array.from(document.getElementsByTagName('*'))
    .filter(element => element.localName.toLowerCase() === 'placemark');
  const results: SavedDestination[] = [];

  for (const placemark of placemarks) {
    const point = Array.from(placemark.getElementsByTagName('*'))
      .find(element => element.localName.toLowerCase() === 'point');
    if (!point) continue;
    const coordinatesElement = Array.from(point.getElementsByTagName('*'))
      .find(element => element.localName.toLowerCase() === 'coordinates');
    const tuple = coordinatesElement?.textContent?.trim().split(/[\s]+/)[0];
    if (!tuple) continue;
    const values = tuple.split(',');
    if (values.length < 2) throw new Error('Un marcador KML tiene coordenadas incompletas.');
    const longitude = Number(values[0]);
    const latitude = Number(values[1]);
    if (!isValidCoordinates(latitude, longitude)) {
      throw new Error('Coordenadas inválidas en un marcador KML.');
    }
    results.push(destination(
      results.length,
      directText(placemark, 'name'),
      directText(placemark, 'description'),
      latitude,
      longitude,
    ));
    if (results.length > MAX_PLACES) throw new Error('El archivo contiene más de 10000 lugares.');
  }

  if (results.length === 0) {
    throw new Error('El KML no contiene marcadores de tipo Point. Las líneas y áreas no se importan como lugares.');
  }
  return results;
}
