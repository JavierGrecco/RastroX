/**
 * Converts KML route and point features to GPX 1.1 for the existing
 * Trailence import pipeline. Supported geometries are LineString, gx:Track
 * and Point. Polygon rings and display-only styling are not routes.
 */
export class KmlFormat {
  private static readonly GPX_NS = 'http://www.topografix.com/GPX/1/1';

  public static isKml(file: ArrayBuffer): boolean {
    const prefix = new TextDecoder().decode(file.slice(0, Math.min(file.byteLength, 8192)));
    return /<(?:[A-Za-z_][\w.-]*:)?kml(?:\s|>)/i.test(prefix);
  }

  public static convertToGpx(file: ArrayBuffer): ArrayBuffer {
    let xml: string;
    try {
      xml = new TextDecoder('utf-8', {fatal: true}).decode(file);
    } catch {
      throw new Error('El archivo KML no está codificado como UTF-8 válido.');
    }
    if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(xml)) {
      throw new Error('El archivo KML contiene declaraciones XML no permitidas.');
    }

    const input = new DOMParser().parseFromString(xml, 'application/xml');
    if (input.querySelector('parsererror') || input.doctype) throw new Error('El archivo KML no contiene XML válido.');
    if (input.documentElement?.localName.toLowerCase() !== 'kml') {
      throw new Error('El elemento raíz no es kml; el archivo no es KML.');
    }

    const output = document.implementation.createDocument(this.GPX_NS, 'gpx', null);
    const root = output.documentElement;
    root.setAttribute('version', '1.1');
    root.setAttribute('creator', 'RastroX KML importer');

    const children = (element: Element, name: string): Element[] => {
      const result: Element[] = [];
      for (let i = 0; i < element.children.length; i++) {
        const current = element.children.item(i)!;
        if (current.localName === name) result.push(current);
      }
      return result;
    };
    const child = (element: Element, name: string) => children(element, name)[0];
    const descendants = (element: Element, name: string): Element[] =>
      Array.from(element.getElementsByTagName('*')).filter(e => e.localName === name);
    const value = (element: Element, name: string) => child(element, name)?.textContent?.trim() || undefined;
    const appendText = (parent: Element, name: string, text?: string) => {
      if (!text) return;
      const node = output.createElementNS(this.GPX_NS, name);
      node.textContent = text;
      parent.appendChild(node);
    };

    type Coordinate = {lng: number; lat: number; ele?: number};
    const parseTuple = (tuple: string): Coordinate | undefined => {
      const parts = tuple.trim().split(',');
      if (parts.length < 2) return undefined;
      const lng = Number(parts[0]), lat = Number(parts[1]);
      if (!Number.isFinite(lng) || !Number.isFinite(lat) || lng < -180 || lng > 180 || lat < -90 || lat > 90) return undefined;
      const altitude = parts.length > 2 && parts[2].trim() ? Number(parts[2]) : undefined;
      return {lng, lat, ele: altitude !== undefined && Number.isFinite(altitude) ? altitude : undefined};
    };
    const parseCoordinates = (text?: string): Coordinate[] =>
      (text ?? '').trim().split(/\s+/).filter(Boolean).map(parseTuple)
        .filter((p): p is Coordinate => p !== undefined);
    const appendTrackPoint = (parent: Element, point: Coordinate, time?: string) => {
      const node = output.createElementNS(this.GPX_NS, 'trkpt');
      node.setAttribute('lat', String(point.lat));
      node.setAttribute('lon', String(point.lng));
      appendText(node, 'ele', point.ele === undefined ? undefined : String(point.ele));
      if (time && Number.isFinite(Date.parse(time))) appendText(node, 'time', new Date(time).toISOString());
      parent.appendChild(node);
    };
    const appendWaypoint = (point: Coordinate, name?: string, description?: string) => {
      const node = output.createElementNS(this.GPX_NS, 'wpt');
      node.setAttribute('lat', String(point.lat));
      node.setAttribute('lon', String(point.lng));
      appendText(node, 'ele', point.ele === undefined ? undefined : String(point.ele));
      appendText(node, 'name', name);
      appendText(node, 'desc', description);
      root.appendChild(node);
    };

    const documents = descendants(input.documentElement, 'Document');
    const docName = documents.length ? value(documents[0], 'name') : value(input.documentElement, 'name');
    if (docName) {
      const metadata = output.createElementNS(this.GPX_NS, 'metadata');
      appendText(metadata, 'name', docName);
      root.appendChild(metadata);
    }

    let tracksCreated = 0;
    for (const placemark of descendants(input.documentElement, 'Placemark')) {
      const name = value(placemark, 'name');
      const description = value(placemark, 'description');
      const track = output.createElementNS(this.GPX_NS, 'trk');
      appendText(track, 'name', name);
      appendText(track, 'desc', description);
      let segmentsCreated = 0;

      // Each LineString becomes a separate segment, preserving gaps in MultiGeometry.
      for (const line of descendants(placemark, 'LineString')) {
        const coords = parseCoordinates(child(line, 'coordinates')?.textContent ?? undefined);
        if (!coords.length) continue;
        const segment = output.createElementNS(this.GPX_NS, 'trkseg');
        for (const point of coords) appendTrackPoint(segment, point);
        track.appendChild(segment);
        segmentsCreated++;
      }

      // Google gx:Track uses parallel when/coord sequences.
      for (const gxTrack of descendants(placemark, 'Track')) {
        if (!gxTrack.namespaceURI?.includes('/kml/ext/2.2')) continue;
        const times = children(gxTrack, 'when').map(n => n.textContent?.trim() ?? '');
        const coords = children(gxTrack, 'coord');
        const segment = output.createElementNS(this.GPX_NS, 'trkseg');
        let pointCount = 0;
        for (let i = 0; i < coords.length; i++) {
          const parts = (coords[i].textContent ?? '').trim().split(/\s+/);
          if (parts.length < 2) continue;
          const point = parseTuple(parts.join(','));
          if (!point) continue;
          appendTrackPoint(segment, point, times[i]);
          pointCount++;
        }
        if (pointCount) {
          track.appendChild(segment);
          segmentsCreated++;
        }
      }

      if (segmentsCreated) {
        root.appendChild(track);
        tracksCreated++;
      }

      // KML Point features stay as waypoints, never connected by invented lines.
      for (const pointElement of descendants(placemark, 'Point')) {
        const coords = parseCoordinates(child(pointElement, 'coordinates')?.textContent ?? undefined);
        if (coords.length) appendWaypoint(coords[0], name, description);
      }
    }

    const waypointCount = root.getElementsByTagNameNS(this.GPX_NS, 'wpt').length;
    if (!tracksCreated && !waypointCount) {
      throw new Error('El archivo KML no contiene recorridos ni puntos GPS válidos.');
    }

    // GPX import expects a track container. A point-only file gets an empty
    // segment so its waypoints can be imported without creating a fake route.
    if (!tracksCreated && waypointCount) {
      const track = output.createElementNS(this.GPX_NS, 'trk');
      appendText(track, 'name', docName || 'Puntos KML');
      track.appendChild(output.createElementNS(this.GPX_NS, 'trkseg'));
      root.appendChild(track);
    }

    const bytes = new TextEncoder().encode(new XMLSerializer().serializeToString(output));
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  }
}
