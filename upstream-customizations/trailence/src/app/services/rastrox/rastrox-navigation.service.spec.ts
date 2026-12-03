import {RastroxNavigationService} from './rastrox-navigation.service';
import {GeolocationService} from '@trailence/services/geolocation/geolocation.service';
import {ScreenLockService} from '@trailence/services/screen-lock/screen-lock.service';
import {RastroxTripPlanningService} from './rastrox-trip-planning.service';

describe('RastroxNavigationService off-route retry behavior', () => {
  let service: RastroxNavigationService;
  let rerouteAttempt: jasmine.Spy;

  beforeEach(() => {
    service = new RastroxNavigationService(
      {} as GeolocationService,
      {} as ScreenLockService,
      {} as RastroxTripPlanningService,
    );
    rerouteAttempt = spyOn<any>(service as any, 'tryStreetReroute')
      .and.returnValue(Promise.resolve());
    (service as any).routeContext = {
      name: 'Prueba',
      destination: {latitude: -27.36, longitude: -55.9},
      enabled: true,
      profile: 'foot-walking',
      attempts: 0,
      lastAttemptAt: 0,
    };
  });

  it('rechecks later GPS updates while the navigation remains off-route', () => {
    (service as any).applyStatus({active: true, paused: false, offRoute: true});
    (service as any).applyStatus({
      active: true,
      paused: false,
      offRoute: true,
      currentLatitude: -27.36,
      currentLongitude: -55.9,
      gpsAccuracyMeters: 5,
      currentFixTimestampMs: Date.now(),
    });

    expect(rerouteAttempt).toHaveBeenCalledTimes(2);
  });

  it('does not request automatic recalculation while paused', () => {
    (service as any).applyStatus({active: true, paused: true, offRoute: true});
    expect(rerouteAttempt).not.toHaveBeenCalled();
  });

  it('does not request automatic recalculation after navigation stops', () => {
    (service as any).applyStatus({active: false, paused: false, offRoute: true});
    expect(rerouteAttempt).not.toHaveBeenCalled();
  });
});
