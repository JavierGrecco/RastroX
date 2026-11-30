import FitParser, { getFitGarminProductDisplayName, getFitManufacturerName, getFitSportName, getFitSubSportName, type ParsedFit } from '../../../../../fit-parser/src/fit-parser.js';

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

  private static toJson(value: unknown): string {
    return JSON.stringify(value, (_key, item) =>
      typeof item === 'bigint' ? item.toString() : item,
    );
  }

  private static recordMetrics(record: NonNullable<ParsedFit['records']>[number]): Record<string, unknown> {
    const excluded = new Set([
      'position_lat', 'position_long', 'altitude', 'enhanced_altitude',
      'timestamp', 'speed', 'enhanced_speed',
    ]);
    const metrics: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(record)) {
      if (excluded.has(key) || value === undefined) continue;
      if (
        value === null ||
        typeof value === 'number' ||
        typeof value === 'string' ||
        typeof value === 'boolean' ||
        Array.isArray(value) ||
        ArrayBuffer.isView(value) ||
        value instanceof ArrayBuffer ||
        (typeof value === 'object' && value.constructor === Object)
      ) {
        metrics[key] = value;
      }
    }
    return metrics;
  }

  private static fitSummary(parsedFiles: ParsedFit[]): Record<string, unknown> {
    return {
      format: 'FIT',
      files: parsedFiles.map(parsed => ({
        protocolVersion: parsed.protocolVersion ?? null,
        profileVersion: parsed.profileVersion ?? null,
        fileIds: (parsed.file_ids ?? []).map(item => ({
          ...item,
          manufacturerName: getFitManufacturerName(item.manufacturer),
          productDisplayName: getFitGarminProductDisplayName(item.product),
        })),
        sessions: (parsed.sessions ?? []).map(({laps: _laps, ...session}) => ({
          ...session,
          sportName: getFitSportName(session.sport),
          subSportName: getFitSubSportName(session.sub_sport),
        })),
        laps: (parsed.laps ?? []).map(({records: _records, lengths: _lengths, ...lap}) => lap),
        events: parsed.events ?? [],
        sports: parsed.sports ?? [],
        coursePoints: parsed.course_points ?? [],
        heartRateZones: parsed.hr_zone ?? [],
        powerZones: parsed.power_zone ?? [],
        timeInZones: parsed.time_in_zone ?? [],
        activityMetrics: parsed.activity_metrics ?? [],
        userMetrics: parsed.user_metrics ?? [],
        splits: parsed.splits ?? [],
        splitSummaries: parsed.split_summaries ?? [],
        developerDataIds: parsed.developer_data_ids ?? [],
        fieldDescriptions: parsed.field_descriptions ?? [],
        rawDeveloperFields: parsed.raw_developer_fields ?? [],
        rawMessages: parsed.raw_messages ?? [],
        unmappedMessages: parsed.unmapped_messages ?? [],
        // Preserve other recognized FIT message families without duplicating records,
        // sessions, laps, events or the course points already represented above.
        otherMessages: (() => {
          const {
            record: _records,
            session: _sessions,
            lap: _laps,
            event: _events,
            course_point: _coursePoints,
            file_id: _fileIds,
            developer_data_id: _developerDataIds,
            field_description: _fieldDescriptions,
            ...messages
          } = parsed.messages ?? {};
          return messages;
        })(),
        hrv: parsed.hrv ?? [],
        deviceInfos: parsed.device_infos ?? [],
      })),
    };
  }

  public static async convertToGpx(file: ArrayBuffer): Promise<ArrayBuffer> {
    if (!this.isFit(file)) throw new Error('El archivo no tiene una cabecera FIT válida.');

    let parsedFiles: ParsedFit[];
    try {
      parsedFiles = await new FitParser({
        force: false,
        strict: true,
        mode: 'both',
        lengthUnit: 'm',
        speedUnit: 'm/s',
        temperatureUnit: 'celsius',
        includeRawDeveloperFields: true,
        includeRawMessages: true,
        includeUnmappedMessages: true,
      }).parseFilesAsync(file);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error('No se pudo validar o leer el archivo FIT: ' + detail);
    }
    if (parsedFiles.length === 0) throw new Error('El archivo FIT no contiene actividades ni recorridos.');

    const output = document.implementation.createDocument(this.GPX_NS, 'gpx', null);
    const root = output.documentElement;
    root.setAttribute('version', '1.1');
    root.setAttribute('creator', 'RastroX');

    const appendText = (parent: Element, name: string, value?: string): void => {
      if (value === undefined || value.length === 0) return;
      const element = output.createElementNS(this.GPX_NS, name);
      element.textContent = value;
      parent.appendChild(element);
    };
    const appendExtension = (parent: Element, name: string, value: string): void => {
      const element = output.createElementNS('https://trailence.org/schemas/gpx_extension/1', 'ext:' + name);
      element.textContent = value;
      parent.appendChild(element);
    };

    const metadata = output.createElementNS(this.GPX_NS, 'metadata');
    const metadataExtensions = output.createElementNS(this.GPX_NS, 'extensions');
    appendExtension(metadataExtensions, 'fit_summary', this.toJson(this.fitSummary(parsedFiles)));
    metadata.appendChild(metadataExtensions);
    root.appendChild(metadata);

    let importedPointCount = 0;
    let importedWaypointCount = 0;
    for (const [fileIndex, parsed] of parsedFiles.entries()) {
      const fileType = parsed.file_ids?.find(item => item.type !== undefined)?.type;
      if (typeof fileType === 'string' && fileType !== 'activity' && fileType !== 'course') {
        throw new Error('El archivo FIT no es una actividad ni un recorrido compatible.');
      }

      const sportNames = [...new Set((parsed.sessions ?? [])
        .map(session => getFitSportName(session.sport))
        .filter((sport): sport is string => typeof sport === 'string' && sport.length > 0))];
      const defaultName = fileType === 'course' ? 'Recorrido FIT' : 'Actividad FIT';
      const trackName = sportNames.length > 0
        ? (fileIndex > 0 ? 'Actividad FIT ' + (fileIndex + 1) + ' - ' : 'Actividad FIT - ') + sportNames.join(' / ')
        : fileIndex > 0 ? defaultName + ' ' + (fileIndex + 1) : defaultName;

      const allRecords = parsed.records ?? [];
      const isValidGpsRecord = (record: NonNullable<ParsedFit['records']>[number]): boolean => {
        const lat = record.position_lat;
        const lon = record.position_long;
        return typeof lat === 'number' && Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
          typeof lon === 'number' && Number.isFinite(lon) && lon >= -180 && lon <= 180;
      };
      const records = allRecords.filter(isValidGpsRecord);
      const lapRecords = (parsed.laps ?? []).map(lap => lap.records ?? []);
      const mappedRecordCount = lapRecords.reduce((count, lap) => count + lap.length, 0);
      const lapSegments = lapRecords
        .map(lap => lap.filter(isValidGpsRecord))
        .filter(segment => segment.length > 0);
      const recordSegments = mappedRecordCount === allRecords.length && lapSegments.length > 0
        ? lapSegments
        : records.length > 0 ? [records] : [];

      let track: Element | undefined;
      if (recordSegments.length > 0) {
        track = output.createElementNS(this.GPX_NS, 'trk');
        appendText(track, 'name', trackName);
        for (const segmentRecords of recordSegments) {
          const segment = output.createElementNS(this.GPX_NS, 'trkseg');
          for (const record of segmentRecords) {
            const point = output.createElementNS(this.GPX_NS, 'trkpt');
            point.setAttribute('lat', String(record.position_lat));
            point.setAttribute('lon', String(record.position_long));
            const altitude = record.enhanced_altitude ?? record.altitude;
            if (typeof altitude === 'number' && Number.isFinite(altitude)) appendText(point, 'ele', String(altitude));
            if (record.timestamp instanceof Date && Number.isFinite(record.timestamp.getTime())) appendText(point, 'time', record.timestamp.toISOString());

            const extensions = output.createElementNS(this.GPX_NS, 'extensions');
            const speed = record.enhanced_speed ?? record.speed;
            if (typeof speed === 'number' && Number.isFinite(speed)) appendExtension(extensions, 'speed', String(speed));
            const metrics = this.recordMetrics(record);
            if (Object.keys(metrics).length > 0) appendExtension(extensions, 'fit_metrics', this.toJson(metrics));
            if (extensions.childNodes.length > 0) point.appendChild(extensions);
            segment.appendChild(point);
            importedPointCount++;
          }
          track.appendChild(segment);
        }
        root.appendChild(track);
      }

      for (const coursePoint of parsed.course_points ?? []) {
        const lat = coursePoint.position_lat;
        const lon = coursePoint.position_long;
        if (typeof lat !== 'number' || !Number.isFinite(lat) || lat < -90 || lat > 90 ||
            typeof lon !== 'number' || !Number.isFinite(lon) || lon < -180 || lon > 180) continue;
        const waypoint = output.createElementNS(this.GPX_NS, 'wpt');
        waypoint.setAttribute('lat', String(lat));
        waypoint.setAttribute('lon', String(lon));
        appendText(waypoint, 'name', coursePoint.name || 'Punto de recorrido');
        if (coursePoint.timestamp instanceof Date && Number.isFinite(coursePoint.timestamp.getTime())) appendText(waypoint, 'time', coursePoint.timestamp.toISOString());
        root.appendChild(waypoint);
        importedWaypointCount++;
      }

      if (!track && (parsed.course_points ?? []).length > 0) {
        track = output.createElementNS(this.GPX_NS, 'trk');
        appendText(track, 'name', trackName);
        track.appendChild(output.createElementNS(this.GPX_NS, 'trkseg'));
        root.appendChild(track);
      }
    }

    if (importedPointCount === 0 && importedWaypointCount === 0) {
      throw new Error('El archivo FIT no contiene puntos GPS válidos para importar.');
    }
    const bytes = new TextEncoder().encode(new XMLSerializer().serializeToString(output));
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  }
}
