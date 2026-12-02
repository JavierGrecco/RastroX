import {
  distanceToOsmWayMeters,
  hasPublicRerouteAccess,
  isNearestPublicStreet,
  isStreetOnlyReroute,
  mapOpenRouteServiceTurnType,
} from './rastrox-road-reroute.utils';

describe('RastroX street-only reroute policy', () => {
  it('accepts routes composed only of normal roads and streets', () => {
    expect(isStreetOnlyReroute('driving-car', [[0, 8, 1], [8, 14, 2], [14, 22, 3]])).toBeTrue();
    expect(isStreetOnlyReroute('foot-walking', [[0, 8, 1], [8, 14, 3]])).toBeTrue();
  });

  it('allows dedicated cycleways only for cycling', () => {
    expect(isStreetOnlyReroute('cycling-regular', [[0, 8, 6], [8, 14, 3]])).toBeTrue();
    expect(isStreetOnlyReroute('driving-car', [[0, 8, 6]])).toBeFalse();
    expect(isStreetOnlyReroute('foot-walking', [[0, 8, 6]])).toBeFalse();
  });

  it('rejects path, track, footway, steps, ferry, construction and unknown waytypes', () => {
    for (const waytype of [0, 4, 5, 7, 8, 9, 10, 99]) {
      expect(isStreetOnlyReroute('driving-car', [[0, 10, waytype]])).withContext('waytype ' + waytype).toBeFalse();
      expect(isStreetOnlyReroute('cycling-regular', [[0, 10, waytype]])).withContext('waytype ' + waytype).toBeFalse();
      expect(isStreetOnlyReroute('foot-walking', [[0, 10, waytype]])).withContext('waytype ' + waytype).toBeFalse();
    }
  });

  it('fails closed when the provider omits or malforms waytype data', () => {
    expect(isStreetOnlyReroute('driving-car', undefined)).toBeFalse();
    expect(isStreetOnlyReroute('driving-car', [])).toBeFalse();
    expect(isStreetOnlyReroute('driving-car', [[0, 5]])).toBeFalse();
    expect(isStreetOnlyReroute('driving-car', [[0, 5, 'street']])).toBeFalse();
  });

  it('rejects private, closed or profile-incompatible OSM ways', () => {
    expect(hasPublicRerouteAccess({highway: 'residential'}, 'driving-car')).toBeTrue();
    expect(hasPublicRerouteAccess({highway: 'track'}, 'driving-car')).toBeFalse();
    expect(hasPublicRerouteAccess({highway: 'residential', access: 'private'}, 'driving-car')).toBeFalse();
    expect(hasPublicRerouteAccess({highway: 'residential', motor_vehicle: 'no'}, 'driving-car')).toBeFalse();
    expect(hasPublicRerouteAccess({highway: 'cycleway'}, 'cycling-regular')).toBeTrue();
    expect(hasPublicRerouteAccess({highway: 'cycleway'}, 'driving-car')).toBeFalse();
    expect(hasPublicRerouteAccess({highway: 'path'}, 'foot-walking')).toBeFalse();
  });
  it('requires the nearest mapped highway to be a public street, not a nearby parallel road', () => {
    const road = {
      tags: {highway: 'residential'},
      geometry: [{lat: 0.00005, lon: -0.001}, {lat: 0.00005, lon: 0.001}],
    };
    const parallelPath = {
      tags: {highway: 'path'},
      geometry: [{lat: 0.00001, lon: -0.001}, {lat: 0.00001, lon: 0.001}],
    };
    expect(isNearestPublicStreet(0, 0, 'foot-walking', [road])).toBeTrue();
    expect(isNearestPublicStreet(0, 0, 'foot-walking', [road, parallelPath])).toBeFalse();
    expect(isNearestPublicStreet(0, 0, 'foot-walking', [parallelPath])).toBeFalse();
    expect(isNearestPublicStreet(0, 0, 'foot-walking', [])).toBeFalse();
  });

  it('measures distance to the actual road geometry and rejects distant roads', () => {
    const geometry = [{lat: 0.0001, lon: -0.001}, {lat: 0.0001, lon: 0.001}];
    expect(distanceToOsmWayMeters(0, 0, geometry)).toBeGreaterThan(10);
    expect(isNearestPublicStreet(0, 0, 'driving-car', [{
      tags: {highway: 'residential'}, geometry,
    }])).toBeFalse();
  });

  it('rejects a private road even when it is the nearest mapped way', () => {
    expect(isNearestPublicStreet(0, 0, 'driving-car', [{
      tags: {highway: 'residential', access: 'private'},
      geometry: [{lat: 0.00001, lon: -0.001}, {lat: 0.00001, lon: 0.001}],
    }])).toBeFalse();
  });

  it('maps ORS turns to native Spanish guidance cues without duplicating roundabout exits', () => {
    expect(mapOpenRouteServiceTurnType(0)).toBe('TL');
    expect(mapOpenRouteServiceTurnType(1)).toBe('TR');
    expect(mapOpenRouteServiceTurnType(2)).toBe('TSHL');
    expect(mapOpenRouteServiceTurnType(3)).toBe('TSHR');
    expect(mapOpenRouteServiceTurnType(4)).toBe('TSLL');
    expect(mapOpenRouteServiceTurnType(5)).toBe('TSLR');
    expect(mapOpenRouteServiceTurnType(7)).toBe('RNDB');
    expect(mapOpenRouteServiceTurnType(8)).toBeUndefined();
    expect(mapOpenRouteServiceTurnType(9)).toBe('TU');
    expect(mapOpenRouteServiceTurnType(12)).toBe('KL');
    expect(mapOpenRouteServiceTurnType(13)).toBe('KR');
    expect(mapOpenRouteServiceTurnType(6)).toBeUndefined();
    expect(mapOpenRouteServiceTurnType(99)).toBeUndefined();
    expect(mapOpenRouteServiceTurnType('0')).toBeUndefined();
  });

});
