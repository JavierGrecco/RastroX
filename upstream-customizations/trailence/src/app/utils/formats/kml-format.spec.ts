import { KmlFormat } from './kml-format';

const buffer = (xml: string): ArrayBuffer => {
  const bytes = new TextEncoder().encode(xml);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
};

describe('KmlFormat', () => {
  const kmlNs = 'http://www.opengis.net/kml/2.2';
  const gpxNs = 'http://www.topografix.com/GPX/1/1';

  it('converts LineString routes and Point placemarks to GPX tracks and waypoints', () => {
    const file = buffer(`<?xml version="1.0"?>
      <kml xmlns="${kmlNs}"><Document><name>Travesía</name>
        <Placemark><name>Sendero</name><description>Camino</description>
          <LineString><coordinates>-55.1,-27.1,120 -55.2,-27.2,125</coordinates></LineString>
        </Placemark>
        <Placemark><name>Mirador</name><Point><coordinates>-55.3,-27.3,150</coordinates></Point></Placemark>
      </Document></kml>`);
    expect(KmlFormat.isKml(file)).toBeTrue();
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(KmlFormat.convertToGpx(file)), 'application/xml');
    expect(doc.getElementsByTagNameNS(gpxNs, 'name')[0].textContent).toBe('Travesía');
    expect(doc.getElementsByTagNameNS(gpxNs, 'trk').length).toBe(1);
    expect(doc.getElementsByTagNameNS(gpxNs, 'trkpt').length).toBe(2);
    expect(doc.getElementsByTagNameNS(gpxNs, 'wpt').length).toBe(1);
    expect(doc.getElementsByTagNameNS(gpxNs, 'wpt')[0].getAttribute('lat')).toBe('-27.3');
    expect(doc.getElementsByTagNameNS(gpxNs, 'ele')[0].textContent).toBe('120');
  });

  it('keeps multiple LineStrings as separate segments', () => {
    const file = buffer(`<kml xmlns="${kmlNs}"><Placemark><MultiGeometry>
      <LineString><coordinates>10,20 11,21</coordinates></LineString>
      <LineString><coordinates>12,22 13,23</coordinates></LineString>
    </MultiGeometry></Placemark></kml>`);
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(KmlFormat.convertToGpx(file)), 'application/xml');
    expect(doc.getElementsByTagNameNS(gpxNs, 'trkseg').length).toBe(2);
    expect(doc.getElementsByTagNameNS(gpxNs, 'trkpt').length).toBe(4);
  });

  it('converts gx:Track coordinates with their timestamps', () => {
    const file = buffer(`<kml xmlns="${kmlNs}" xmlns:gx="http://www.google.com/kml/ext/2.2">
      <Placemark><gx:Track>
        <when>2025-01-02T10:00:00Z</when><when>2025-01-02T10:00:10Z</when>
        <gx:coord>-55.1 -27.1 120</gx:coord><gx:coord>-55.2 -27.2 125</gx:coord>
      </gx:Track></Placemark></kml>`);
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(KmlFormat.convertToGpx(file)), 'application/xml');
    expect(doc.getElementsByTagNameNS(gpxNs, 'trkpt').length).toBe(2);
    expect(doc.getElementsByTagNameNS(gpxNs, 'time')[0].textContent).toBe('2025-01-02T10:00:00.000Z');
    expect(doc.getElementsByTagNameNS(gpxNs, 'ele')[0].textContent).toBe('120');
  });

  it('imports point-only documents as waypoints without drawing a path', () => {
    const file = buffer(`<kml xmlns="${kmlNs}"><Placemark><name>Inicio</name><Point>
      <coordinates>10,20,30</coordinates>
    </Point></Placemark></kml>`);
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(KmlFormat.convertToGpx(file)), 'application/xml');
    expect(doc.getElementsByTagNameNS(gpxNs, 'wpt').length).toBe(1);
    expect(doc.getElementsByTagNameNS(gpxNs, 'trkpt').length).toBe(0);
    expect(doc.getElementsByTagNameNS(gpxNs, 'trkseg').length).toBe(1);
  });

  it('rejects invalid coordinates if no valid geometry remains', () => {
    const file = buffer(`<kml xmlns="${kmlNs}"><Placemark><LineString>
      <coordinates>200,95 -55.1,120</coordinates>
    </LineString></Placemark></kml>`);
    expect(() => KmlFormat.convertToGpx(file)).toThrowError(/no contiene recorridos ni puntos GPS válidos/i);
  });

  it('rejects DTD/entities, malformed XML and another root element', () => {
    expect(() => KmlFormat.convertToGpx(buffer('<!DOCTYPE kml [<!ENTITY x "test">]><kml/>')))
      .toThrowError(/declaraciones XML no permitidas/i);
    expect(() => KmlFormat.convertToGpx(buffer('<kml>'))).toThrowError(/XML válido/i);
    expect(() => KmlFormat.convertToGpx(buffer('<gpx/>'))).toThrowError(/no es KML/i);
  });
});
