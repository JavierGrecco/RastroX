import * as L from 'leaflet';
import { of } from 'rxjs';
import { handleMapOffline } from './map-tiles-layer-offline';

function createFakeImage(): HTMLImageElement {
  return {
    src: '',
    onload: null,
    onerror: null,
    classList: {
      add: jasmine.createSpy('classList.add'),
      remove: jasmine.createSpy('classList.remove'),
    },
    style: {},
  } as unknown as HTMLImageElement;
}

describe('handleMapOffline OSM image fallback', () => {
  const tileUrl = 'https://tile.openstreetmap.org/12/2201/3150.png';

  function createTileLayer(
    offlineMap: {getTile: jasmine.Spy},
    image: HTMLImageElement,
    internet: boolean,
  ): L.TileLayer {
    spyOn(document, 'createElement').and.returnValue(image);
    spyOn(globalThis, 'fetch').and.returnValue(
      Promise.reject(new TypeError('Failed to fetch: simulated browser CORS failure')),
    );

    const network = {
      internet,
      internet$: of(internet),
    };
    const i18n = {texts: {mapNotAvailable: 'Mapa no disponible'}};
    return handleMapOffline(
      'osm',
      'OpenStreetMap',
      {} as L.TileLayer,
      () => tileUrl,
      network as any,
      offlineMap as any,
      i18n as any,
    );
  }

  it('uses a plain image request after fetch fails with a CORS error', async () => {
    const image = createFakeImage();
    const offlineMap = {getTile: jasmine.createSpy('getTile').and.returnValue(of(null))};
    const layer = createTileLayer(offlineMap, image, true);
    const done = jasmine.createSpy('done');
    const coords = new L.Point(2201, 3150) as L.Coords;
    coords.z = 12;

    const returned = (layer as any).createTile(coords, done);
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(returned).toBe(image);
    expect((image as any).src).toBe(tileUrl);
    expect((image as any).crossOrigin).toBeUndefined();
    expect(offlineMap.getTile).not.toHaveBeenCalled();

    (image.onload as any)(new Event('load'));
    expect(done).toHaveBeenCalledWith(undefined, image);
  });

  it('uses a cached local tile when the direct image request also fails', async () => {
    const image = createFakeImage();
    const cachedTile = {
      toBase64: () => Promise.resolve('cGl4ZWw='),
      getContentType: () => 'image/png',
    };
    const offlineMap = {getTile: jasmine.createSpy('getTile').and.returnValue(of(cachedTile))};
    const layer = createTileLayer(offlineMap, image, false);
    const done = jasmine.createSpy('done');
    const coords = new L.Point(2201, 3150) as L.Coords;
    coords.z = 12;

    (layer as any).createTile(coords, done);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(typeof (image.onerror)).toBe('function');

    (image.onerror as any)(new Event('error'));
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(offlineMap.getTile).toHaveBeenCalledTimes(1);
    expect((image as any).src).toBe('data:image/png;base64,cGl4ZWw=');
    expect(done).toHaveBeenCalledWith(undefined, image);
  });
});
