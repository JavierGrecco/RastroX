import {
  isCatalogPlaceMappable,
  withSavedCatalogCoordinates,
  MISIONES_PLACE_CATALOG,
} from './rastrox-place-catalog';

describe('Misiones offline place catalogue', () => {

  it('has stable unique IDs and a traceable source for every place', () => {
    const ids = MISIONES_PLACE_CATALOG.map(place => place.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const place of MISIONES_PLACE_CATALOG) {
      expect(place.id.length).toBeGreaterThan(2);
      expect(place.name.length).toBeGreaterThan(1);
      expect(place.sources.length).toBeGreaterThan(0);
      expect(place.sources[0].url).toMatch(/^https:\/\//);
      expect(place.geography.countryCode).toBe('AR');
      expect(place.geography.provinceName).toBe('Misiones');
      expect(place.activities.length).toBeGreaterThan(0);
    }
  });

  it('does not place records on the map when coordinates are not sourced', () => {
    const ungeocoded = MISIONES_PLACE_CATALOG.find(place => place.id === 'iguazu-cataratas');
    expect(ungeocoded).toBeDefined();
    expect(isCatalogPlaceMappable(ungeocoded!)).toBeFalse();

    const geocoded = MISIONES_PLACE_CATALOG.find(place => place.id === 'salto-encantado-escondido');
    expect(geocoded).toBeDefined();
    expect(isCatalogPlaceMappable(geocoded!)).toBeTrue();
    expect(geocoded!.coordinateSource).toContain('Misiones.com.ar');
    expect(geocoded!.coordinateAccuracy).toBe('approximate');
  });

  it('uses a saved local geocode for the catalog card and map marker', () => {
    const cataratas = MISIONES_PLACE_CATALOG.find(place => place.id === 'iguazu-cataratas')!;
    expect(isCatalogPlaceMappable(cataratas)).toBeFalse();
    const located = withSavedCatalogCoordinates(cataratas, {
      catalogPlaceId: cataratas.id, latitude: -25.69, longitude: -54.44,
      coordinateAccuracy: 'approximate', coordinateSource: 'Photon · OpenStreetMap',
    });
    expect(isCatalogPlaceMappable(located)).toBeTrue();
    expect(located.latitude).toBe(-25.69);
    expect(located.coordinateAccuracy).toBe('approximate');
    expect(withSavedCatalogCoordinates(cataratas, {
      catalogPlaceId: 'another-place', latitude: 1, longitude: 1,
    })).toBe(cataratas);
  });

  it('includes key attractions, protected areas and productive tourism', () => {
    const names = new Set(MISIONES_PLACE_CATALOG.map(place => place.name));
    expect(names.has('Cataratas del Iguazú')).toBeTrue();
    expect(names.has('Saltos del Moconá')).toBeTrue();
    expect(names.has('Salto Encantado')).toBeTrue();
    expect(names.has('Salto Krysiuk')).toBeTrue();
    expect(names.has('Salto Paca')).toBeTrue();
    expect(names.has('Salto Teodoro Cuenca')).toBeTrue();
    expect(names.has('Salto Golondrina')).toBeTrue();
    expect(names.has('Salto Escondido')).toBeTrue();
    expect(names.has('Salto Sokalski')).toBeTrue();
    expect(names.has('Parque Provincial Urugua-í')).toBeTrue();
    expect(names.has('Reserva de Biosfera Yabotí')).toBeTrue();
    expect(names.has('Mate Point Yerba Mate Amanda / La Cachuera')).toBeTrue();
  });

  it('flags private access and seasonal water conditions rather than assuming public entry', () => {
    const mayno = MISIONES_PLACE_CATALOG.find(place => place.id === 'san-vicente-mayno');
    expect(mayno?.access).toBe('private-permission');
    const mocona = MISIONES_PLACE_CATALOG.find(place => place.id === 'el-soberbio-mocona');
    expect(mocona?.access).toBe('seasonal-or-weather-dependent');
    const unknownPin = MISIONES_PLACE_CATALOG.find(place => place.id === 'guarani-sokalski');
    expect(unknownPin?.latitude).toBeUndefined();
  });

});
