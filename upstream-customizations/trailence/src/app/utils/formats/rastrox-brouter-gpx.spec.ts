import { TrailActivity } from '@trailence/model/dto/trail-activity';
import { convertBRouterGeoJsonToGpx } from './rastrox-brouter-gpx';

describe('convertBRouterGeoJsonToGpx', () => {
  const metadata = {
    name: 'Oberá & Panambí',
    description: 'Región Misiones <offline>; datos OSM 2026-11-30',
    activity: TrailActivity.HIKING,
  };

  it('converts a BRouter LineString to GPX and preserves elevation and activity', () => {
    const geoJson = JSON.stringify({
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        properties: {'track-length': '2500', 'filtered ascend': '120'},
        geometry: {
          type: 'LineString',
          coordinates: [[-55.12, -27.48, 245], [-55.13, -27.49, 251], [-55.14, -27.50]],
        },
      }],
    });

    const bytes = convertBRouterGeoJsonToGpx(geoJson, metadata);
    const gpx = new TextDecoder().decode(bytes);

    expect(gpx).toContain('<name>Oberá &amp; Panambí</name>');
    expect(gpx).toContain('<desc>Región Misiones &lt;offline&gt;; datos OSM 2026-11-30</desc>');
    expect(gpx).toContain('<ext:activity>hiking</ext:activity>');
    expect(gpx).toContain('<trkpt lat="-27.48" lon="-55.12"><ele>245</ele></trkpt>');
    expect(gpx).toContain('<trkpt lat="-27.49" lon="-55.13"><ele>251</ele></trkpt>');
    expect(gpx).toContain('<trkpt lat="-27.5" lon="-55.14"></trkpt>');
    expect(gpx).not.toContain('<time>');
  });

  it('rejects invalid GeoJSON and malformed coordinates', () => {
    expect(() => convertBRouterGeoJsonToGpx('{invalid', metadata)).toThrowError(/GeoJSON inválido/);
    expect(() => convertBRouterGeoJsonToGpx(JSON.stringify({type: 'FeatureCollection', features: []}), metadata))
      .toThrowError(/no contiene una línea válida/);
    expect(() => convertBRouterGeoJsonToGpx(JSON.stringify({
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        geometry: {type: 'LineString', coordinates: [[200, -27.4], [-55, -27.5]]},
      }],
    }), metadata)).toThrowError(/fuera de rango/);
  });

  it('rejects routes that exceed configured payload or point limits', () => {
    expect(() => convertBRouterGeoJsonToGpx('', metadata)).toThrowError(/vacío/);
    expect(() => convertBRouterGeoJsonToGpx(JSON.stringify({
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        geometry: {type: 'LineString', coordinates: [[-55, -27]]},
      }],
    }), metadata)).toThrowError(/no contiene una línea válida/);
  });
});
