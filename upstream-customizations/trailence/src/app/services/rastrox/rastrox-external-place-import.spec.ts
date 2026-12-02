import { parseGpxDestinationWaypoints, parseKmlDestinationPoints } from './rastrox-external-place-import';

describe('RastroX external place import', () => {
  it('imports GPX waypoints without converting track points into saved places', () => {
    const xml = `<?xml version="1.0"?>
      <gpx version="1.1" creator="Komoot" xmlns="http://www.topografix.com/GPX/1/1">
        <wpt lat="-27.1" lon="-55.1"><name>Salto</name><desc>Mirador</desc></wpt>
        <trk><trkseg><trkpt lat="-27.2" lon="-55.2"/><trkpt lat="-27.3" lon="-55.3"/></trkseg></trk>
      </gpx>`;
    const places = parseGpxDestinationWaypoints(xml);
    expect(places.length).toBe(1);
    expect(places[0].name).toBe('Salto');
    expect(places[0].description).toBe('Mirador');
    expect(places[0].latitude).toBe(-27.1);
    expect(places[0].longitude).toBe(-55.1);
    expect(places[0].source).toBe('import');
  });

  it('imports KML Point placemarks and skips lines and polygons', () => {
    const xml = `<kml xmlns="http://www.opengis.net/kml/2.2"><Document>
      <Placemark><name>Cascada</name><description>Visita</description>
        <Point><coordinates>-55.1,-27.1,120</coordinates></Point>
      </Placemark>
      <Placemark><name>Camino</name><LineString><coordinates>-55.1,-27.1 -55.2,-27.2</coordinates></LineString></Placemark>
    </Document></kml>`;
    const places = parseKmlDestinationPoints(xml);
    expect(places.length).toBe(1);
    expect(places[0].name).toBe('Cascada');
    expect(places[0].description).toBe('Visita');
    expect(places[0].latitude).toBe(-27.1);
    expect(places[0].longitude).toBe(-55.1);
  });

  it('rejects XML external entity declarations and invalid coordinates', () => {
    expect(() => parseGpxDestinationWaypoints('<!DOCTYPE gpx [<!ENTITY x "test">]><gpx/>'))
      .toThrowError(/declaraciones XML no permitidas/i);
    expect(() => parseKmlDestinationPoints('<kml><Placemark><Point><coordinates>200,95</coordinates></Point></Placemark></kml>'))
      .toThrowError(/Coordenadas inválidas/i);
  });

  it('does not misclassify GPX track points as saved places', () => {
    expect(() => parseGpxDestinationWaypoints('<gpx><trk><trkseg><trkpt lat="-27" lon="-55"/></trkseg></trk></gpx>'))
      .toThrowError(/no contiene waypoints/i);
  });
});
