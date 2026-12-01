import JSZip from 'jszip';
import { RastroxMapPackService } from './rastrox-map-pack.service';

describe('RastroxMapPackService', () => {

  const layer = {
    name: 'osm',
    minZoom: 0,
    maxZoom: 19,
    tileMimeFormat: 'image/png',
  };

  async function makePack(
    tiles: {path: string, bytes?: number[]}[],
    manifest: Record<string, unknown> = {
      format: 'rastrox-map-pack',
      version: 1,
      layer: 'osm',
      scheme: 'xyz',
      tileMimeFormat: 'image/png',
    },
  ): Promise<ArrayBuffer> {
    const zip = new JSZip();
    zip.file('rastrox-map-pack.json', JSON.stringify(manifest));
    for (const tile of tiles) {
      zip.file(tile.path, new Uint8Array(tile.bytes ?? [137, 80, 78, 71]));
    }
    return zip.generateAsync({type: 'arraybuffer'});
  }

  function createService(importTileBatch?: jasmine.Spy): RastroxMapPackService {
    const offline = {
      importTileBatch: importTileBatch ?? jasmine.createSpy('importTileBatch').and.callFake(
        async (_layer: string, items: unknown[]) => items.length,
      ),
    };
    const layers = {layers: [layer]};
    return new RastroxMapPackService(offline as any, layers as any);
  }

  it('imports valid XYZ tiles into the selected local layer', async () => {
    const store = jasmine.createSpy('importTileBatch').and.callFake(
      async (_layer: string, items: {z: number, x: number, y: number, blob: Blob}[]) => items.length,
    );
    const service = createService(store);
    const file = await makePack([
      {path: 'tiles/3/1/2.png'},
      {path: 'tiles/3/1/3.png'},
    ]);

    const result = await service.importZip(file);

    expect(result).toEqual({layerName: 'osm', total: 2, imported: 2, skipped: 0});
    expect(store).toHaveBeenCalledTimes(1);
    expect(store).toHaveBeenCalledWith('osm', jasmine.arrayContaining([
      jasmine.objectContaining({z: 3, x: 1, y: 2, blob: jasmine.any(Blob)}),
      jasmine.objectContaining({z: 3, x: 1, y: 3, blob: jasmine.any(Blob)}),
    ]));
  });

  it('converts TMS rows to XYZ before storing', async () => {
    const store = jasmine.createSpy('importTileBatch').and.resolveTo(1);
    const service = createService(store);
    const file = await makePack(
      [{path: 'tiles/2/1/0.png'}],
      {format: 'rastrox-map-pack', version: 1, layer: 'osm', scheme: 'tms', tileMimeFormat: 'image/png'},
    );

    await service.importZip(file);

    expect(store).toHaveBeenCalledWith('osm', [
      jasmine.objectContaining({z: 2, x: 1, y: 3}),
    ]);
  });

  it('rejects a ZIP without a RastroX map manifest', async () => {
    const zip = new JSZip();
    zip.file('tiles/2/1/1.png', new Uint8Array([1]));
    const file = await zip.generateAsync({type: 'arraybuffer'});
    await expectAsync(createService().importZip(file)).toBeRejectedWithError(/Falta el manifiesto/);
  });

  it('rejects unknown layers and mismatching image formats', async () => {
    const unknownLayer = await makePack(
      [{path: 'tiles/2/1/1.png'}],
      {format: 'rastrox-map-pack', version: 1, layer: 'untrusted-layer', scheme: 'xyz', tileMimeFormat: 'image/png'},
    );
    await expectAsync(createService().importZip(unknownLayer)).toBeRejectedWithError(/La capa indicada no existe/);

    const wrongMime = await makePack(
      [{path: 'tiles/2/1/1.jpg'}],
      {format: 'rastrox-map-pack', version: 1, layer: 'osm', scheme: 'xyz', tileMimeFormat: 'image/jpeg'},
    );
    await expectAsync(createService().importZip(wrongMime)).toBeRejectedWithError(/no coincide con la capa/);
  });

  it('rejects invalid zooms, coordinates, duplicate normalized keys and oversized tiles', async () => {
    const invalidZoom = await makePack([{path: 'tiles/25/0/0.png'}]);
    await expectAsync(createService().importZip(invalidZoom)).toBeRejectedWithError(/Nivel de zoom fuera de rango/);

    const invalidCoordinates = await makePack([{path: 'tiles/2/4/0.png'}]);
    await expectAsync(createService().importZip(invalidCoordinates)).toBeRejectedWithError(/Coordenadas XYZ\/TMS fuera de rango/);

    const duplicates = await makePack([
      {path: 'tiles/2/1/1.png'},
      {path: 'tiles/02/01/01.png'},
    ]);
    await expectAsync(createService().importZip(duplicates)).toBeRejectedWithError(/misma coordenada/);

    const oversized = await makePack([{path: 'tiles/2/1/1.png', bytes: new Array(8 * 1024 * 1024 + 1).fill(1)}]);
    await expectAsync(createService().importZip(oversized)).toBeRejectedWithError(/Tamaño de tesela inválido/);
  });

});
