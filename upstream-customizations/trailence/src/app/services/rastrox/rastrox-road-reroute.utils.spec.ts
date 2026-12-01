import {
  hasPublicRerouteAccess,
  isStreetOnlyReroute,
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
});
