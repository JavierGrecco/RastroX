import { FitFormat } from './fit-format';

async function createFitFile(latitude = -27.1, longitude = -55.1): Promise<ArrayBuffer> {
  const { FitBaseType, FitEncoder } = await import('fit-file-parser');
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
    ]);
  };
  writeRecord(start, latitude, longitude, 245);
  writeRecord(start + 10, latitude - 0.001, longitude - 0.001, 247);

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
