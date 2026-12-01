import { FitFormat } from './fit-format';
import FitParser, { FitBaseType, FitEncoder, getFitManufacturerName } from '../../../../../fit-parser/src/fit-parser.js';

async function createFitFile(latitude = -27.1, longitude = -55.1, withLapBoundaries = false): Promise<ArrayBuffer> {
  const encoder = new FitEncoder();
  const start = FitEncoder.toFitTimestamp(new Date('2025-06-01T10:00:00.000Z'));
  encoder.writeMessage(0, [
    {number: 0, size: 1, baseType: FitBaseType.Enum, value: 4},
    {number: 1, size: 2, baseType: FitBaseType.Uint16, value: 1},
    {number: 2, size: 2, baseType: FitBaseType.Uint16, value: 1},
    {number: 4, size: 4, baseType: FitBaseType.Uint32, value: start},
  ]);

  const semicircles = (degrees: number) => Math.round((degrees * 0x80000000) / 180);
  const writeRecord = (timestamp: number, lat: number, lon: number, altitude: number) => {
    encoder.writeMessage(20, [
      {number: 253, size: 4, baseType: FitBaseType.Uint32, value: timestamp},
      {number: 0, size: 4, baseType: FitBaseType.Sint32, value: semicircles(lat)},
      {number: 1, size: 4, baseType: FitBaseType.Sint32, value: semicircles(lon)},
      {number: 2, size: 2, baseType: FitBaseType.Uint16, value: (altitude + 500) * 5},
      {number: 3, size: 1, baseType: FitBaseType.Uint8, value: 155},
      {number: 4, size: 1, baseType: FitBaseType.Uint8, value: 82},
      {number: 6, size: 2, baseType: FitBaseType.Uint16, value: 3200},
      {number: 7, size: 2, baseType: FitBaseType.Uint16, value: 245},
      {number: 13, size: 1, baseType: FitBaseType.Sint8, value: 18},
    ]);
  };
  if (withLapBoundaries) {
    const writeLap = (startTime: number) => encoder.writeMessage(19, [
      {number: 2, size: 4, baseType: FitBaseType.Uint32, value: startTime},
    ]);
    writeLap(start);
    writeRecord(start, latitude, longitude, 245);
    writeRecord(start + 5, latitude - 0.0005, longitude - 0.0005, 246);
    writeLap(start + 10);
    writeRecord(start + 10, latitude - 0.001, longitude - 0.001, 247);
    writeRecord(start + 15, latitude - 0.0015, longitude - 0.0015, 248);
  } else {
    writeRecord(start, latitude, longitude, 245);
    writeRecord(start + 10, latitude - 0.001, longitude - 0.001, 247);
  }

  const bytes = encoder.close();
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

describe('FitFormat', () => {
  const gpxNs = 'http://www.topografix.com/GPX/1/1';

  it('detects FIT and converts valid GPS records, altitude and timestamps', async () => {
    const file = await createFitFile();
    expect(FitFormat.isFit(file)).toBeTrue();

    const converted = await FitFormat.convertToGpx(file);
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(converted), 'application/xml');
    const points = doc.getElementsByTagNameNS(gpxNs, 'trkpt');

    expect(doc.documentElement.localName).toBe('gpx');
    expect(doc.getElementsByTagNameNS(gpxNs, 'trk').length).toBe(1);
    expect(points.length).toBe(2);
    expect(Number(points[0].getAttribute('lat'))).toBeCloseTo(-27.1, 5);
    expect(Number(points[0].getAttribute('lon'))).toBeCloseTo(-55.1, 5);
    expect(points[0].getElementsByTagNameNS(gpxNs, 'ele')[0].textContent).toBe('245');
    expect(points[0].getElementsByTagNameNS(gpxNs, 'time')[0].textContent).toBe('2025-06-01T10:00:00.000Z');
    const extNs = 'https://trailence.org/schemas/gpx_extension/1';
    const metrics = JSON.parse(doc.getElementsByTagNameNS(extNs, 'fit_metrics')[0].textContent ?? '{}');
    expect(metrics.heart_rate).toBe(155);
    expect(metrics.cadence).toBe(82);
    expect(metrics.power).toBe(245);
    expect(metrics.temperature).toBe(18);
    const summary = JSON.parse(doc.getElementsByTagNameNS(extNs, 'fit_summary')[0].textContent ?? '{}');
    expect(summary.format).toBe('FIT');
    expect(summary.files.length).toBe(1);
    // Raw messages are retained by the parser, not only the fields RastroX maps to GPX.
    expect(summary.files[0].rawMessages.length).toBeGreaterThan(0);
    // Profile lookup itself is tested with a known manufacturer code; this tiny fixture
    // intentionally contains only minimal file-id fields and may omit manufacturer metadata.
    expect(getFitManufacturerName(1)).toBe('garmin');
  });

  it('preserves FIT lap boundaries as independent GPX segments', async () => {
    const file = await createFitFile(-27.1, -55.1, true);
    const parsed = await new FitParser({mode: 'both', force: false, strict: true}).parseAsync(file);

    expect(parsed.laps?.map(lap => lap.records?.length)).toEqual([2, 2]);

    const converted = await FitFormat.convertToGpx(file);
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(converted), 'application/xml');
    const segments = doc.getElementsByTagNameNS(gpxNs, 'trkseg');

    expect(segments.length).toBe(2);
    expect(segments[0].getElementsByTagNameNS(gpxNs, 'trkpt').length).toBe(2);
    expect(segments[1].getElementsByTagNameNS(gpxNs, 'trkpt').length).toBe(2);
  });

  it('imports concatenated FIT files in order without merging their tracks', async () => {
    const first = new Uint8Array(await createFitFile(-27.1, -55.1));
    const second = new Uint8Array(await createFitFile(-27.2, -55.2));
    const concatenated = new Uint8Array(first.length + second.length);
    concatenated.set(first, 0);
    concatenated.set(second, first.length);
    const file = concatenated.buffer;

    const converted = await FitFormat.convertToGpx(file);
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(converted), 'application/xml');
    const tracks = doc.getElementsByTagNameNS(gpxNs, 'trk');
    const points = doc.getElementsByTagNameNS(gpxNs, 'trkpt');
    const extNs = 'https://trailence.org/schemas/gpx_extension/1';
    const summary = JSON.parse(doc.getElementsByTagNameNS(extNs, 'fit_summary')[0].textContent ?? '{}');

    expect(tracks.length).toBe(2);
    expect(points.length).toBe(4);
    expect(summary.files.length).toBe(2);
    expect(Number(points[0].getAttribute('lat'))).toBeCloseTo(-27.1, 5);
    expect(Number(points[2].getAttribute('lat'))).toBeCloseTo(-27.2, 5);
  });

  it('rejects non-FIT content before decoding', async () => {
    const bytes = new TextEncoder().encode('<gpx/>');
    const file = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    expect(FitFormat.isFit(file)).toBeFalse();
    await expectAsync(FitFormat.convertToGpx(file)).toBeRejectedWithError(/cabecera FIT válida/i);
  });

  it('rejects FIT files with a damaged CRC', async () => {
    const valid = await createFitFile();
    const damaged = valid.slice(0);
    new Uint8Array(damaged)[damaged.byteLength - 1] ^= 0xFF;
    await expectAsync(FitFormat.convertToGpx(damaged)).toBeRejectedWithError(/validar o leer el archivo FIT/i);
  });

  it('rejects activities with no valid GPS coordinates', async () => {
    const invalidCoordinates = await createFitFile(100, 10);
    await expectAsync(FitFormat.convertToGpx(invalidCoordinates))
      .toBeRejectedWithError(/no contiene puntos GPS válidos/i);
  });
});
