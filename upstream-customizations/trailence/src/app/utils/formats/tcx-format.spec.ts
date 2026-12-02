import { TcxFormat } from './tcx-format';

const toBuffer = (xml: string): ArrayBuffer => {
  const bytes = new TextEncoder().encode(xml);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
};

describe('TcxFormat', () => {
  const sample = `<?xml version="1.0" encoding="UTF-8"?>
<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
  <Activities>
    <Activity Sport="Biking">
      <Id>2025-05-10T09:30:00Z</Id>
      <Lap StartTime="2025-05-10T09:30:00Z">
        <Track>
          <Trackpoint><Time>2025-05-10T09:30:00Z</Time><Position><LatitudeDegrees>-27.1234</LatitudeDegrees><LongitudeDegrees>-55.1234</LongitudeDegrees></Position><AltitudeMeters>245.5</AltitudeMeters></Trackpoint>
          <Trackpoint><Time>2025-05-10T09:30:10Z</Time><Position><LatitudeDegrees>-27.1240</LatitudeDegrees><LongitudeDegrees>-55.1240</LongitudeDegrees></Position><AltitudeMeters>247</AltitudeMeters></Trackpoint>
        </Track>
      </Lap>
      <Lap StartTime="2025-05-10T09:30:20Z">
        <Track><Trackpoint><Time>2025-05-10T09:30:20Z</Time><Position><LatitudeDegrees>-27.1250</LatitudeDegrees><LongitudeDegrees>-55.1250</LongitudeDegrees></Position></Trackpoint></Track>
      </Lap>
    </Activity>
  </Activities>
</TrainingCenterDatabase>`;

  it('detects TCX and converts activities and laps to GPX tracks and segments', () => {
    const file = toBuffer(sample);
    expect(TcxFormat.isTcx(file)).toBeTrue();

    const converted = TcxFormat.convertToGpx(file);
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(converted), 'application/xml');
    const ns = 'http://www.topografix.com/GPX/1/1';
    expect(doc.documentElement.localName).toBe('gpx');

    const tracks = Array.from(doc.getElementsByTagNameNS(ns, 'trk'));
    expect(tracks.length).toBe(1);
    expect(tracks[0].getElementsByTagNameNS(ns, 'trkseg').length).toBe(2);
    expect(tracks[0].getElementsByTagNameNS(ns, 'trkpt').length).toBe(3);
    expect(tracks[0].getElementsByTagNameNS(ns, 'name')[0].textContent).toContain('Biking');
    expect(tracks[0].getElementsByTagNameNS(ns, 'ele')[0].textContent).toBe('245.5');
    expect(tracks[0].getElementsByTagNameNS(ns, 'time')[0].textContent).toBe('2025-05-10T09:30:00.000Z');
  });

  it('imports course tracks when there are no activity tracks', () => {
    const file = toBuffer(`<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2">
      <Courses><Course><Name>Ruta de prueba</Name><Track><Trackpoint>
        <Position><LatitudeDegrees>10</LatitudeDegrees><LongitudeDegrees>20</LongitudeDegrees></Position>
      </Trackpoint></Track></Course></Courses>
    </TrainingCenterDatabase>`);
    const ns = 'http://www.topografix.com/GPX/1/1';
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(TcxFormat.convertToGpx(file)), 'application/xml');
    expect(doc.getElementsByTagNameNS(ns, 'trkpt').length).toBe(1);
    expect(doc.getElementsByTagNameNS(ns, 'name')[0].textContent).toBe('Ruta de prueba');
  });

  it('rejects a file without valid GPS coordinates', () => {
    const file = toBuffer(`<TrainingCenterDatabase><Activities><Activity><Lap><Track>
      <Trackpoint><Position><LatitudeDegrees>91</LatitudeDegrees><LongitudeDegrees>20</LongitudeDegrees></Position></Trackpoint>
    </Track></Lap></Activity></Activities></TrainingCenterDatabase>`);
    expect(() => TcxFormat.convertToGpx(file)).toThrowError(/no contiene puntos GPS válidos/i);
  });

  it('rejects DTD and entity declarations', () => {
    const file = toBuffer(`<!DOCTYPE TrainingCenterDatabase [<!ENTITY x "value">]>
      <TrainingCenterDatabase><Activities /></TrainingCenterDatabase>`);
    expect(() => TcxFormat.convertToGpx(file)).toThrowError(/declaraciones XML no permitidas/i);
  });

  it('rejects malformed XML and documents with another root element', () => {
    expect(() => TcxFormat.convertToGpx(toBuffer('<TrainingCenterDatabase>'))).toThrowError(/XML válido/i);
    expect(() => TcxFormat.convertToGpx(toBuffer('<gpx />'))).toThrowError(/no es TCX/i);
  });
});
