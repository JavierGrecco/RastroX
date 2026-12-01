import { TrailActivity } from '@trailence/model/dto/trail-activity';
import { TrailSourceType } from '@trailence/model/dto/trail';
import { GpxFormatRaw } from './gpx-format-raw';

describe('RastroX external route metadata in GPX', () => {

  it('preserves Wikiloc author, source URL, activity and published route fields', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <gpx version="1.1" creator="Wikiloc.com" xmlns="http://www.topografix.com/GPX/1/1">
        <metadata>
          <name>Sendero de prueba</name>
          <desc>Recorrido compartido públicamente por su autor.</desc>
          <author><name>Autora de prueba</name></author>
          <link href="https://es.wikiloc.com/rutas-senderismo/sendero-de-prueba-123456"/>
          <keywords>selva, senderismo, Misiones</keywords>
          <copyright author="Autora de prueba"><license>CC BY 4.0</license></copyright>
          <extensions>
            <difficulty>Moderado</difficulty>
            <technical_difficulty>Fácil</technical_difficulty>
            <distance>5,2 km</distance>
            <ascent>170 m</ascent>
          </extensions>
        </metadata>
        <trk>
          <name>Sendero de prueba</name>
          <type>hiking</type>
          <trkseg>
            <trkpt lat="-27.1000" lon="-55.1000"><ele>300</ele></trkpt>
            <trkpt lat="-27.1010" lon="-55.1010"><ele>320</ele></trkpt>
          </trkseg>
        </trk>
      </gpx>`;
    const file = new TextEncoder().encode(xml).buffer;
    const imported = GpxFormatRaw.importGpxRaw(
      file,
      'rastrox-local',
      'my-trails',
      TrailSourceType.FILE_IMPORT,
      'wikiloc-test.gpx',
      Date.now(),
      new DOMParser(),
    );

    expect(imported.trail.name).toBe('Sendero de prueba');
    expect(imported.trail.sourceUrl).toBe('https://es.wikiloc.com/rutas-senderismo/sendero-de-prueba-123456');
    expect(imported.trail.activity).toBe(TrailActivity.HIKING);
    expect(imported.trail.externalMetadata?.provider).toBe('Wikiloc');
    expect(imported.trail.externalMetadata?.author).toBe('Autora de prueba');
    expect(imported.trail.externalMetadata?.difficulty).toBe('Moderado');
    expect(imported.trail.externalMetadata?.technicalDifficulty).toBe('Fácil');
    expect(imported.trail.externalMetadata?.publishedDistance).toBe('5,2 km');
    expect(imported.trail.externalMetadata?.publishedAscent).toBe('170 m');
    expect(imported.trail.externalMetadata?.license).toBe('CC BY 4.0');
    expect(imported.trail.externalMetadata?.keywords).toEqual(['selva', 'senderismo', 'Misiones']);
  });

  it('does not classify unrelated GPX files as Wikiloc', () => {
    const xml = `<?xml version="1.0"?>
      <gpx version="1.1" creator="Other GPS" xmlns="http://www.topografix.com/GPX/1/1">
        <metadata><name>Track propio</name></metadata>
        <trk><trkseg>
          <trkpt lat="-27.1" lon="-55.1"/>
          <trkpt lat="-27.2" lon="-55.2"/>
        </trkseg></trk>
      </gpx>`;
    const imported = GpxFormatRaw.importGpxRaw(
      new TextEncoder().encode(xml).buffer,
      'rastrox-local',
      'my-trails',
      TrailSourceType.FILE_IMPORT,
      'track.gpx',
      Date.now(),
      new DOMParser(),
    );

    // Preserve the GPX creator as provenance without misclassifying it as Wikiloc.
    expect(imported.trail.externalMetadata?.provider).toBe('Other GPS');
    expect(imported.trail.externalMetadata?.provider).not.toBe('Wikiloc');
    expect(imported.trail.externalMetadata?.author).toBeUndefined();
    expect(imported.trail.externalMetadata?.difficulty).toBeUndefined();
    expect(imported.trail.activity).toBeUndefined();
  });

});
