/**
 * Converts Garmin Training Center XML (TCX) tracks to GPX 1.1,
 * reusing Trailence's existing route import pipeline.
 * TCX-only sensor fields are not guessed or synthesized.
 */
export class TcxFormat {
  private static readonly GPX_NAMESPACE = 'http://www.topografix.com/GPX/1/1';

  public static isTcx(file: ArrayBuffer): boolean {
    if (file.byteLength === 0) return false;
    const prefix = new TextDecoder().decode(file.slice(0, Math.min(file.byteLength, 8192)));
    return /<(?:[A-Za-z_][\w.-]*:)?TrainingCenterDatabase(?:\s|>)/.test(prefix);
  }

  public static convertToGpx(file: ArrayBuffer): ArrayBuffer {
    let source: string;
    try {
      source = new TextDecoder('utf-8', { fatal: true }).decode(file);
    } catch {
      throw new Error('El archivo TCX no está codificado como UTF-8 válido.');
    }

    if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(source)) {
      throw new Error('El archivo TCX contiene declaraciones XML no permitidas.');
    }

    const input = new DOMParser().parseFromString(source, 'application/xml');
    if (input.querySelector('parsererror') || input.doctype) {
      throw new Error('El archivo TCX no contiene XML válido.');
    }
    if (input.documentElement?.localName !== 'TrainingCenterDatabase') {
      throw new Error('El elemento raíz no es TrainingCenterDatabase; el archivo no es TCX.');
    }

    const output = document.implementation.createDocument(this.GPX_NAMESPACE, 'gpx', null);
    const root = output.documentElement;
    root.setAttribute('version', '1.1');
    root.setAttribute('creator', 'RastroX TCX importer');

    const child = (parent: Element, localName: string): Element | undefined => {
      for (let i = 0; i < parent.children.length; i++) {
        const current = parent.children.item(i)!;
        if (current.localName === localName) return current;
      }
      return undefined;
    };

    const children = (parent: Element, localName: string): Element[] => {
      const result: Element[] = [];
      for (let i = 0; i < parent.children.length; i++) {
        const current = parent.children.item(i)!;
        if (current.localName === localName) result.push(current);
      }
      return result;
    };

    const value = (parent: Element, localName: string): string | undefined =>
      child(parent, localName)?.textContent?.trim() || undefined;

    const appendText = (parent: Element, localName: string, text: string | undefined): void => {
      if (!text) return;
      const element = output.createElementNS(this.GPX_NAMESPACE, localName);
      element.textContent = text;
      parent.appendChild(element);
    };

    const appendTrackpoints = (gpxSegment: Element, tcxTrack: Element): number => {
      let importedPoints = 0;
      for (const tcxPoint of children(tcxTrack, 'Trackpoint')) {
        const position = child(tcxPoint, 'Position');
        if (!position) continue;
        const latitudeText = value(position, 'LatitudeDegrees');
        const longitudeText = value(position, 'LongitudeDegrees');
        if (latitudeText === undefined || longitudeText === undefined) continue;

        const latitude = Number(latitudeText);
        const longitude = Number(longitudeText);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
            latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) continue;

        const point = output.createElementNS(this.GPX_NAMESPACE, 'trkpt');
        point.setAttribute('lat', String(latitude));
        point.setAttribute('lon', String(longitude));

        const altitudeText = value(tcxPoint, 'AltitudeMeters');
        if (altitudeText !== undefined) {
          const altitude = Number(altitudeText);
          if (Number.isFinite(altitude)) appendText(point, 'ele', String(altitude));
        }

        const timeText = value(tcxPoint, 'Time');
        if (timeText && Number.isFinite(Date.parse(timeText))) {
          appendText(point, 'time', new Date(timeText).toISOString());
        }

        gpxSegment.appendChild(point);
        importedPoints++;
      }
      return importedPoints;
    };

    const appendTrack = (
      tcxContainer: Element,
      trackName: string | undefined,
      description: string | undefined,
      includeLapTracks: boolean
    ): boolean => {
      const gpxTrack = output.createElementNS(this.GPX_NAMESPACE, 'trk');
      appendText(gpxTrack, 'name', trackName);
      appendText(gpxTrack, 'desc', description);
      let segmentCount = 0;

      const appendSegment = (tcxTrack: Element): void => {
        const segment = output.createElementNS(this.GPX_NAMESPACE, 'trkseg');
        if (appendTrackpoints(segment, tcxTrack) > 0) {
          gpxTrack.appendChild(segment);
          segmentCount++;
        }
      };

      if (includeLapTracks) {
        for (const lap of children(tcxContainer, 'Lap')) {
          for (const tcxTrack of children(lap, 'Track')) appendSegment(tcxTrack);
        }
      }
      // Some exporters put Track directly under Activity; Courses do so normally.
      for (const tcxTrack of children(tcxContainer, 'Track')) appendSegment(tcxTrack);

      if (segmentCount === 0) return false;
      root.appendChild(gpxTrack);
      return true;
    };

    const activities = child(input.documentElement, 'Activities');
    let importedTracks = 0;
    if (activities) {
      for (const activity of children(activities, 'Activity')) {
        const sport = activity.getAttribute('Sport') || 'Actividad';
        const start = value(activity, 'Id');
        const notes = value(activity, 'Notes');
        const title = notes || [sport, start ? start.slice(0, 10) : undefined].filter(Boolean).join(' ');
        if (appendTrack(activity, title, notes, true)) importedTracks++;
      }
    }

    // Planned TCX courses are used when the document has no activity tracks.
    if (importedTracks === 0) {
      const courses = child(input.documentElement, 'Courses');
      if (courses) {
        for (const course of children(courses, 'Course')) {
          const name = value(course, 'Name') || 'Recorrido TCX';
          if (appendTrack(course, name, value(course, 'Notes'), false)) importedTracks++;

          for (const coursePoint of children(course, 'CoursePoint')) {
            const position = child(coursePoint, 'Position');
            if (!position) continue;
            const latitudeText = value(position, 'LatitudeDegrees');
            const longitudeText = value(position, 'LongitudeDegrees');
            if (latitudeText === undefined || longitudeText === undefined) continue;
            const latitude = Number(latitudeText);
            const longitude = Number(longitudeText);
            if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
                latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) continue;

            const waypoint = output.createElementNS(this.GPX_NAMESPACE, 'wpt');
            waypoint.setAttribute('lat', String(latitude));
            waypoint.setAttribute('lon', String(longitude));
            appendText(waypoint, 'name', value(coursePoint, 'Name'));
            appendText(waypoint, 'desc', value(coursePoint, 'Notes'));
            root.appendChild(waypoint);
          }
        }
      }
    }

    if (importedTracks === 0) {
      throw new Error('El archivo TCX no contiene puntos GPS válidos para importar.');
    }

    const serialized = new XMLSerializer().serializeToString(output);
    const bytes = new TextEncoder().encode(serialized);
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  }
}
