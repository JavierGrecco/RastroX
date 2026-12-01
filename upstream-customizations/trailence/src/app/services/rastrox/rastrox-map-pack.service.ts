import { Injectable } from '@angular/core';
import { MapLayersService } from '@trailence/services/map/map-layers.service';
import { OfflineMapService } from '@trailence/services/map/offline-map.service';

export type RastroxTileScheme = 'xyz' | 'tms';

interface RastroxMapPackManifest {
  format: 'rastrox-map-pack';
  version: 1;
  layer: string;
  scheme: RastroxTileScheme;
  tileMimeFormat: string;
}

interface PendingTile {
  z: number;
  x: number;
  y: number;
  path: string;
  entry: any;
}

export interface RastroxMapPackResult {
  layerName: string;
  total: number;
  imported: number;
  skipped: number;
}

const MANIFEST_NAME = 'rastrox-map-pack.json';
const MAX_COMPRESSED_BYTES = 256 * 1024 * 1024;
const MAX_UNCOMPRESSED_BYTES = 512 * 1024 * 1024;
const MAX_TILE_BYTES = 8 * 1024 * 1024;
const MAX_TILE_COUNT = 100000;
const BATCH_SIZE = 250;

const EXTENSIONS_BY_MIME: Record<string, string[]> = {
  'image/png': ['png'],
  'image/jpeg': ['jpg', 'jpeg'],
  'image/webp': ['webp'],
};

@Injectable({providedIn: 'root'})
export class RastroxMapPackService {

  constructor(
    private readonly offlineMap: OfflineMapService,
    private readonly mapLayers: MapLayersService,
  ) { }

  public async importZip(file: ArrayBuffer): Promise<RastroxMapPackResult> {
    if (!(file instanceof ArrayBuffer) || file.byteLength === 0) {
      throw new Error('El archivo ZIP está vacío o no es válido.');
    }
    if (file.byteLength > MAX_COMPRESSED_BYTES) {
      throw new Error('El paquete supera el límite comprimido de 256 MiB.');
    }

    const JSZip = (await import('jszip')).default;
    let archive: InstanceType<typeof JSZip>;
    try {
      archive = await JSZip.loadAsync(file, {checkCRC32: true});
    } catch (error) {
      throw new Error('No se pudo abrir o validar el ZIP: ' + this.errorText(error));
    }

    const manifestEntry = archive.file(MANIFEST_NAME);
    if (!manifestEntry) {
      throw new Error('Falta el manifiesto rastrox-map-pack.json en la raíz del ZIP.');
    }

    let manifest: RastroxMapPackManifest;
    try {
      manifest = JSON.parse(await manifestEntry.async('string')) as RastroxMapPackManifest;
    } catch {
      throw new Error('El manifiesto del paquete de mapas no contiene JSON válido.');
    }

    if (!manifest || manifest.format !== 'rastrox-map-pack' || manifest.version !== 1) {
      throw new Error('Formato o versión del paquete de mapas no compatibles.');
    }
    if (manifest.scheme !== 'xyz' && manifest.scheme !== 'tms') {
      throw new Error('El esquema de coordenadas debe ser xyz o tms.');
    }

    const layer = this.mapLayers.layers.find(item => item.name === manifest.layer);
    if (!layer) {
      throw new Error('La capa indicada no existe en esta versión de RastroX: ' + String(manifest.layer));
    }
    if (manifest.tileMimeFormat !== layer.tileMimeFormat) {
      throw new Error('El formato de tesela del paquete no coincide con la capa seleccionada.');
    }
    const validExtensions = EXTENSIONS_BY_MIME[manifest.tileMimeFormat];
    if (!validExtensions) {
      throw new Error('Formato de imagen no admitido para paquetes locales: ' + manifest.tileMimeFormat);
    }

    const pending: PendingTile[] = [];
    const normalizedKeys = new Set<string>();
    for (const [path, entry] of Object.entries(archive.files)) {
      if ((entry as any).dir || !path.startsWith('tiles/')) continue;
      const match = path.match(/^tiles\/(\d+)\/(\d+)\/(\d+)\.([a-z0-9]+)$/i);
      if (!match) {
        throw new Error('Ruta de tesela inválida en el ZIP: ' + path);
      }

      const z = Number(match[1]);
      const x = Number(match[2]);
      const sourceY = Number(match[3]);
      const extension = match[4].toLowerCase();
      if (!validExtensions.includes(extension)) {
        throw new Error('Extensión de tesela no compatible con ' + manifest.tileMimeFormat + ': ' + path);
      }
      if (!Number.isSafeInteger(z) || z < layer.minZoom || z > layer.maxZoom || z > 24) {
        throw new Error('Nivel de zoom fuera de rango para la capa ' + layer.name + ': ' + z);
      }

      const matrixSize = 2 ** z;
      if (!Number.isSafeInteger(x) || !Number.isSafeInteger(sourceY) ||
          x < 0 || sourceY < 0 || x >= matrixSize || sourceY >= matrixSize) {
        throw new Error('Coordenadas XYZ/TMS fuera de rango: ' + path);
      }

      const y = manifest.scheme === 'tms' ? matrixSize - 1 - sourceY : sourceY;
      const normalizedKey = z + '_' + y + '_' + x;
      if (normalizedKeys.has(normalizedKey)) {
        throw new Error('El paquete contiene dos teselas para la misma coordenada: ' + normalizedKey);
      }
      normalizedKeys.add(normalizedKey);
      pending.push({z, x, y, path, entry});
      if (pending.length > MAX_TILE_COUNT) {
        throw new Error('El paquete supera el límite de ' + MAX_TILE_COUNT + ' teselas.');
      }
    }

    if (pending.length === 0) {
      throw new Error('El ZIP no contiene teselas bajo tiles/{z}/{x}/{y}.png (o jpg/webp).');
    }

    let totalBytes = 0;
    let imported = 0;
    let batch: {z: number, x: number, y: number, blob: Blob}[] = [];
    for (const tile of pending) {
      let bytes: ArrayBuffer;
      try {
        bytes = await tile.entry.async('arraybuffer');
      } catch (error) {
        throw new Error('No se pudo leer la tesela ' + tile.path + ': ' + this.errorText(error));
      }
      if (bytes.byteLength === 0 || bytes.byteLength > MAX_TILE_BYTES) {
        throw new Error('Tamaño de tesela inválido: ' + tile.path);
      }
      totalBytes += bytes.byteLength;
      if (totalBytes > MAX_UNCOMPRESSED_BYTES) {
        throw new Error('El contenido descomprimido supera el límite de 512 MiB.');
      }

      batch.push({
        z: tile.z,
        x: tile.x,
        y: tile.y,
        blob: new Blob([bytes], {type: manifest.tileMimeFormat}),
      });

      if (batch.length === BATCH_SIZE) {
        imported += await this.offlineMap.importTileBatch(layer.name, batch);
        batch = [];
      }
    }

    if (batch.length > 0) {
      imported += await this.offlineMap.importTileBatch(layer.name, batch);
    }

    return {
      layerName: layer.name,
      total: pending.length,
      imported,
      skipped: pending.length - imported,
    };
  }

  private errorText(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

}
