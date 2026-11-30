import type { ParsedFit } from 'fit-file-parser';

/**
 * Converts FIT activity/course files to GPX 1.1 for Trailence's existing
 * route importer. Decoding occurs locally and checks both FIT CRCs.
 */
export class FitFormat {
  private static readonly GPX_NS = 'http://www.topografix.com/GPX/1/1';

  public static isFit(file: ArrayBuffer): boolean {
    if (file.byteLength < 14) return false;
    const bytes = new Uint8Array(file);
    const headerLength = bytes[0];
    return (headerLength === 12 || headerLength === 14) &&
      file.byteLength >= headerLength + 2 &&
      bytes[8] === 0x2E && bytes[9] === 0x46 &&
      bytes[10] === 0x49 && bytes[11] === 0x54;
  }

  public static async convertToGpx(file: ArrayBuffer): Promise<ArrayBuffer> {
    if (!this.isFit(file)) throw new Error('El archivo no tiene una cabecera FIT válida.');

    let parsed: ParsedFit;
    try {
      const FitParser = (await import('fit-file-parser')).default;
      parsed = await new FitParser({
        force: false,
        strict: true,
        mode: 'both',
        lengthUnit: 'm',
        speedUnit: 'm/s',
      }).parseAsync(file);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error('No se pudo validar o leer el archivo FIT: ' + detail);
    }

    const fileType = parsed.file_ids?.find(item => item.type !== undefined)?.type;
    if (typeof fileType === 'string' && fileType !== 'activity' && fileType !== 'course') {
      throw new Error('El archivo FIT no es una actividad ni un recorrido.');
    }

    const output = document.implementation.createDocument(this.GPX_NS, 'gpx', null);
    const root = output.documentElement;
    root.setAttribute('version', '1.1');
    root.setAttribute('creator', 'RastroX FIT importer');

    const appendText = (parent: Element, name: string, value?: string): void => {
      if (value === undefined || value.length === 0) return;
      const element = output.createElementNS(this.GPX_NS, name);
      element.textContent = value;
      parent.appendChild(element);
    };

    const sportNames: string[] = [];
    for (const session of parsed.sessions ?? []) {
      if (session.sport !== undefined && session.sport !== null) {
        const sport = String(session.sport);
        if (!sportNames.includes(sport)) sportNames.push(sport);
      }
    }
    const trackName = sportNames.length > 0
      ? 'Actividad FIT - ' + sportNames.join(' / ')
      : fileType === 'course' ? 'Recorrido FIT' : 'Actividad FIT';

    const allRecords = parsed.records ?? [];
    const isValidGpsRecord = (record: NonNullable<ParsedFit['records']>[number]): boolean => {
      const lat = record.position_lat;
      const lon = record.position_long;
      return typeof lat === 'number' && Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
        typeof lon === 'number' && Number.isFinite(lon) && lon >= -180 && lon <= 180;
    };
    const records = allRecords.filter(isValidGpsRecord);

    // "both" mode maps every record into its FIT lap while retaining the flat
    // record list. Use lap boundaries only when the parser accounted for every
    // raw record; otherwise fall back to one segment rather than lose points.
    const lapRecords = (parsed.laps ?? []).map(lap => lap.records ?? []);
    const mappedRecordCount = lapRecords.reduce((count, lap) => count + lap.length, 0);
    const lapSegments = lapRecords
      .map(lap => lap.filter(isValidGpsRecord))
      .filter(segment => segment.length > 0);
    const recordSegments = mappedRecordCount === allRecords.length && lapSegments.length > 0
      ? lapSegments
      : records.length > 0 ? [records] : [];

    if (recordSegments.length > 0) {
      const track = output.createElementNS(this.GPX_NS, 'trk');
      appendText(track, 'name', trackName);

      for (const segmentRecords of recordSegments) {
        const segment = output.createElementNS(this.GPX_NS, 'trkseg');
        for (const record of segmentRecords) {
          const point = output.createElementNS(this.GPX_NS, 'trkpt');
          point.setAttribute('lat', String(record.position_lat));
          point.setAttribute('lon', String(record.position_long));

          const altitude = record.enhanced_altitude ?? record.altitude;
          if (typeof altitude === 'number' && Number.isFinite(altitude)) {
            appendText(point, 'ele', String(altitude));
          }
          if (record.timestamp instanceof Date && Number.isFinite(record.timestamp.getTime())) {
            appendText(point, 'time', record.timestamp.toISOString());
          }
          segment.appendChild(point);
        }
        track.appendChild(segment);
      }

      root.appendChild(track);
    }

    let waypointCount = 0;
    for (const coursePoint of parsed.course_points ?? []) {
      const lat = coursePoint.position_lat;
      const lon = coursePoint.position_long;
      if (typeof lat !== 'number' || !Number.isFinite(lat) || lat < -90 || lat > 90 ||
          typeof lon !== 'number' || !Number.isFinite(lon) || lon < -180 || lon > 180) {
        continue;
      }
      const waypoint = output.createElementNS(this.GPX_NS, 'wpt');
      waypoint.setAttribute('lat', String(lat));
      waypoint.setAttribute('lon', String(lon));
      appendText(waypoint, 'name', coursePoint.name || 'Punto de recorrido');
      if (coursePoint.timestamp instanceof Date && Number.isFinite(coursePoint.timestamp.getTime())) {
        appendText(waypoint, 'time', coursePoint.timestamp.toISOString());
      }
      root.appendChild(waypoint);
      waypointCount++;
    }

    if (records.length === 0 && waypointCount === 0) {
      throw new Error('El archivo FIT no contiene puntos GPS válidos para importar.');
    }

    if (records.length === 0 && waypointCount > 0) {
      const track = output.createElementNS(this.GPX_NS, 'trk');
      appendText(track, 'name', trackName);
      track.appendChild(output.createElementNS(this.GPX_NS, 'trkseg'));
      root.appendChild(track);
    }

    const bytes = new TextEncoder().encode(new XMLSerializer().serializeToString(output));
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  }
}
