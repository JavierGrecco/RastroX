import {
  isValidCoordinates,
  parseDestinationsGeoJson,
  parseSharedLocation,
  serializeDestinationsGeoJson,
} from './saved-destinations.utils';
import { SavedDestination } from './saved-destinations.service';

describe('RastroX saved destinations utilities', () => {
  it('validates geographic coordinate ranges', () => {
    expect(isValidCoordinates(-34.6037, -58.3816)).toBeTrue();
    expect(isValidCoordinates(90, 180)).toBeTrue();
    expect(isValidCoordinates(91, 0)).toBeFalse();
    expect(isValidCoordinates(0, -181)).toBeFalse();
    expect(isValidCoordinates(Number.NaN, 0)).toBeFalse();
  });

  it('reads a geo URI', () => {
    expect(parseSharedLocation('geo:-34.6037,-58.3816')).toEqual({
      latitude: -34.6037,
      longitude: -58.3816,
    });
  });

  it('reads coordinates from a Google Maps camera URL', () => {
    expect(parseSharedLocation('https://www.google.com/maps/@-34.6037,-58.3816,15z')).toEqual({
      latitude: -34.6037,
      longitude: -58.3816,
    });
  });

  it('reads coordinates embedded in a Google Maps place URL', () => {
    expect(parseSharedLocation('https://www.google.com/maps/place/place/!3d-34.6037!4d-58.3816')).toEqual({
      latitude: -34.6037,
      longitude: -58.3816,
    });
  });

  it('reads query coordinates and plain coordinate pairs', () => {
    expect(parseSharedLocation('https://maps.google.com/?q=-34.6037%2C-58.3816')).toEqual({
      latitude: -34.6037,
      longitude: -58.3816,
    });
    expect(parseSharedLocation('-34.6037, -58.3816')).toEqual({
      latitude: -34.6037,
      longitude: -58.3816,
    });
  });

  it('does not guess coordinates from short links or place names', () => {
    expect(parseSharedLocation('https://maps.app.goo.gl/example')).toBeUndefined();
    expect(parseSharedLocation('Cerro Catedral, Bariloche')).toBeUndefined();
  });


  it('imports Google Takeout-style GeoJSON properties without losing coordinates', () => {
    const takeout = {
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        geometry: {type: 'Point', coordinates: [-55.1, -27.1]},
        properties: {
          Title: 'Salto reservado',
          'Google Maps URL': 'https://www.google.com/maps/place/example',
        },
      }],
    };
    const imported = parseDestinationsGeoJson(JSON.stringify(takeout));
    expect(imported.length).toBe(1);
    expect(imported[0].name).toBe('Salto reservado');
    expect(imported[0].sourceUrl).toContain('google.com/maps');
    expect(imported[0].latitude).toBe(-27.1);
    expect(imported[0].longitude).toBe(-55.1);
  });

  it('round-trips saved destinations through GeoJSON', () => {
    const destinations: SavedDestination[] = [{
      id: 'old-id',
      name: 'Cerro Catedral',
      description: 'Base del cerro',
      latitude: -41.168,
      longitude: -71.44,
      createdAt: 1700000000000,
      updatedAt: 1700000001000,
      source: 'map',
    }];
    const geoJson = serializeDestinationsGeoJson(destinations);
    const document = JSON.parse(geoJson);
    expect(document.type).toBe('FeatureCollection');
    expect(document.features[0].geometry.coordinates).toEqual([-71.44, -41.168]);

    const imported = parseDestinationsGeoJson(geoJson);
    expect(imported.length).toBe(1);
    expect(imported[0].name).toBe('Cerro Catedral');
    expect(imported[0].description).toBe('Base del cerro');
    expect(imported[0].latitude).toBe(-41.168);
    expect(imported[0].longitude).toBe(-71.44);
    expect(imported[0].source).toBe('import');
    expect(imported[0].id).not.toBe('old-id');
  });

  it('round-trips geocoding accuracy and coordinate provenance through GeoJSON', () => {
    const destination: SavedDestination = {
      id: 'catalog-iguazu', name: 'Cataratas del Iguazú', description: 'Atractivo turístico',
      latitude: -25.69, longitude: -54.44, createdAt: 1700000000000, updatedAt: 1700000001000,
      source: 'catalog', catalogPlaceId: 'iguazu-cataratas', coordinateAccuracy: 'approximate',
      coordinateSource: 'Photon · OpenStreetMap · Puerto Iguazú, Misiones, Argentina',
    };
    const restored = parseDestinationsGeoJson(serializeDestinationsGeoJson([destination]));
    expect(restored[0].coordinateAccuracy).toBe('approximate');
    expect(restored[0].coordinateSource).toContain('Photon');
    expect(restored[0].catalogPlaceId).toBe('iguazu-cataratas');
  });

  it('round-trips fishing spot category and visit notes through GeoJSON', () => {
    const destination: SavedDestination = {
      id: 'fishing-spot',
      name: 'Arroyo favorito',
      description: 'Mucho pique al atardecer',
      latitude: -27.5,
      longitude: -55.2,
      createdAt: 1700000000000,
      updatedAt: 1700000001000,
      source: 'map',
      category: 'fishing',
      fishingDetails: {
        species: 'Dorado, tararira',
        bait: 'Señuelo artificial',
        conditions: 'Agua baja, corriente moderada; mejor al atardecer.',
      },
    };
    const restored = parseDestinationsGeoJson(serializeDestinationsGeoJson([destination]));
    expect(restored[0].category).toBe('fishing');
    expect(restored[0].fishingDetails).toEqual(destination.fishingDetails);
  });

  it('round-trips fishing visit history in GeoJSON', () => {
    const destination: SavedDestination = {
      id: 'fishing-spot-visits',
      name: 'Remanso del arroyo',
      description: 'Punto de pesca',
      latitude: -27.5,
      longitude: -55.2,
      createdAt: 1700000000000,
      updatedAt: 1700000001000,
      source: 'map',
      category: 'fishing',
      fishingVisits: [{
        id: 'visit-1',
        visitedAt: 1700000002000,
        species: 'Dorado',
        bait: 'Señuelo amarillo',
        waterLevel: 'Bajo',
        conditions: 'Corriente lenta al atardecer',
        catchCount: 3,
        largestCatchCm: 62,
        notes: 'Volver con equipo liviano',
      }],
    };
    const restored = parseDestinationsGeoJson(serializeDestinationsGeoJson([destination]));
    expect(restored[0].fishingVisits).toEqual(destination.fishingVisits);
  });

  it('ignores invalid fishing visits without rejecting a valid destination', () => {
    const legacy = {
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        geometry: {type: 'Point', coordinates: [-55.2, -27.5]},
        properties: {
          name: 'Lugar de pesca',
          category: 'fishing',
          fishingVisits: [{id: 'bad', visitedAt: 'ayer', catchCount: -2}],
        },
      }],
    };
    const restored = parseDestinationsGeoJson(JSON.stringify(legacy));
    expect(restored[0].category).toBe('fishing');
    expect(restored[0].fishingVisits).toBeUndefined();
  });

  it('defaults old GeoJSON destinations without a category to general', () => {
    const legacy = {
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        geometry: {type: 'Point', coordinates: [-55.2, -27.5]},
        properties: {name: 'Lugar antiguo', description: 'Sin categoría'},
      }],
    };
    const restored = parseDestinationsGeoJson(JSON.stringify(legacy));
    expect(restored[0].category).toBe('general');
    expect(restored[0].fishingDetails).toBeUndefined();
  });

  it('rejects files over the import size limit', () => {
    expect(() => parseDestinationsGeoJson(' '.repeat(5 * 1024 * 1024 + 1))).toThrowError(/5 MiB/);
  });

  it('rejects non-GeoJSON documents', () => {
    expect(() => parseDestinationsGeoJson('{"type":"Feature"}')).toThrowError(/FeatureCollection/);
    expect(() => parseDestinationsGeoJson('{not json')).toThrowError(/valid JSON/);
  });

  it('rejects invalid coordinates and unnamed features', () => {
    const invalidCoordinates = {
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        geometry: {type: 'Point', coordinates: [200, 95]},
        properties: {name: 'Out of range'},
      }],
    };
    expect(() => parseDestinationsGeoJson(JSON.stringify(invalidCoordinates))).toThrowError(/Invalid coordinates/);

    const missingName = {
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        geometry: {type: 'Point', coordinates: [-58.38, -34.6]},
        properties: {},
      }],
    };
    expect(() => parseDestinationsGeoJson(JSON.stringify(missingName))).toThrowError(/needs a name/);
  });
});
