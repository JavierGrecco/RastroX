import { Injectable } from '@angular/core';
import * as L from 'leaflet';
import { MapLayersService } from '@trailence/services/map/map-layers.service';
import { OfflineMapService } from '@trailence/services/map/offline-map.service';
import { RastroxBRouterService } from './rastrox-brouter.service';
import { RastroXTtsService } from './rastrox-tts.service';
import {
  buildRouteTileRequirements,
  findRegionCoveringRoute,
  getUsableOfflineVoice,
  RastroxRouteCoordinate,
} from './rastrox-offline-readiness.utils';

export interface RastroxOfflineZoomCoverage {
  zoom: number;
  requiredTiles: number;
  missingTiles: number;
}

export interface RastroxOfflineReadinessReport {
  checkedAt: number;
  route: {
    saved: boolean;
    pointCount: number;
    distanceMeters: number;
  };
  map: {
    layerName: string;
    layerDisplayName: string;
    ready: boolean;
    zooms: RastroxOfflineZoomCoverage[];
    error?: string;
  };
  voice: {
    ready: boolean;
    name?: string;
    locale?: string;
    error?: string;
  };
  router: {
    installed: boolean;
    coversRoute: boolean;
    regionName?: string;
    profiles: string[];
    error?: string;
  };
  analysisTruncated: boolean;
  readyToNavigateOffline: boolean;
}

@Injectable({providedIn: 'root'})
export class RastroxOfflineReadinessService {

  constructor(
    private readonly offlineMaps: OfflineMapService,
    private readonly mapLayers: MapLayersService,
    private readonly brouter: RastroxBRouterService,
    private readonly tts: RastroXTtsService,
  ) {}

  /**
   * This check is deliberately local-only: it reads the existing tile cache,
   * embedded BRouter status and the locally installed TTS voice catalogue.
   * It never downloads maps, requests a route or contacts a remote provider.
   */
  public async inspectRoute(
    coordinates: readonly RastroxRouteCoordinate[],
    layerName: string,
    routeSaved: boolean,
  ): Promise<RastroxOfflineReadinessReport> {
    const requestedLayerName = layerName?.trim();
    const fallbackLayer = this.mapLayers.layers.find(
      candidate => candidate.name === this.mapLayers.getDefaultLayer(),
    );
    const selectedLayer = requestedLayerName
      ? this.mapLayers.layers.find(candidate => candidate.name === requestedLayerName)
      : fallbackLayer;
    const selectedLayerName = selectedLayer?.name ?? layerName;

    const zoomLevels = selectedLayer
      ? [12, 14, 16].filter(zoom =>
          zoom >= selectedLayer.minZoom && zoom <= selectedLayer.maxZoom
        )
      : [];

    const sampled = selectedLayer && zoomLevels.length > 0
      ? buildRouteTileRequirements(coordinates, zoomLevels, 100, 25000)
      : undefined;

    const mapZooms: RastroxOfflineZoomCoverage[] = [];
    let mapError: string | undefined;
    if (!selectedLayer) {
      mapError = 'No se encontró la capa cartográfica seleccionada ni la capa predeterminada.';
    } else if (!sampled || sampled.requirements.length === 0) {
      mapError = 'La capa no dispone de niveles de zoom adecuados para comprobar la ruta.';
    } else {
      try {
        for (const requirement of sampled.requirements) {
          const missing = await this.offlineMaps.getTilesToDownload(
            requirement.tiles.map(tile => new L.Point(tile.x, tile.y)),
            requirement.zoom,
            selectedLayer.name,
          );
          mapZooms.push({
            zoom: requirement.zoom,
            requiredTiles: requirement.tiles.length,
            missingTiles: missing.length,
          });
        }
      } catch (error) {
        mapError = this.errorText(error);
      }
    }

    const mapReady = !!selectedLayer && !!sampled && !sampled.truncated &&
      !mapError && mapZooms.length > 0 &&
      mapZooms.every(zoom => zoom.missingTiles === 0);

    let voice: RastroxOfflineReadinessReport['voice'] = {ready: false};
    try {
      const result = await this.tts.getVoices();
      const selectedVoice = getUsableOfflineVoice(result.voices, result.selectedVoice);
      voice = selectedVoice
        ? {ready: true, name: selectedVoice.name, locale: selectedVoice.locale}
        : {
            ready: false,
            error: result.selectedVoice
              ? 'La voz seleccionada no está instalada o requiere conexión. Elegí una voz española latinoamericana offline en Ajustes → Voz de navegación.'
              : 'No hay una voz offline seleccionada. Instalá Daniela o Ald desde Ajustes → Voz de navegación.',
          };
    } catch (error) {
      voice = {
        ready: false,
        error: 'No se pudo consultar el catálogo local de voces: ' + this.errorText(error),
      };
    }

    let router: RastroxOfflineReadinessReport['router'] = {
      installed: false,
      coversRoute: false,
      profiles: [],
    };
    try {
      const status = await this.brouter.getStatus();
      if (status) {
        const region = sampled
          ? findRegionCoveringRoute(
              coordinates,
              status.regions,
            )
          : undefined;
        router = {
          installed: status.ready && status.segmentsInstalled > 0,
          coversRoute: !!region && status.ready,
          regionName: region?.name,
          profiles: status.profiles ?? [],
        };
      }
    } catch (error) {
      router = {
        installed: false,
        coversRoute: false,
        profiles: [],
        error: this.errorText(error),
      };
    }

    const analysisTruncated = sampled?.truncated ?? false;
    const routePointCount = coordinates.length;
    const distanceMeters = sampled?.distanceMeters ?? 0;
    const readyToNavigateOffline = routeSaved && mapReady && voice.ready && !analysisTruncated;

    return {
      checkedAt: Date.now(),
      route: {
        saved: routeSaved,
        pointCount: routePointCount,
        distanceMeters,
      },
      map: {
        layerName: selectedLayerName,
        layerDisplayName: selectedLayer?.displayName ?? selectedLayerName,
        ready: mapReady,
        zooms: mapZooms,
        error: mapError,
      },
      voice,
      router,
      analysisTruncated,
      readyToNavigateOffline,
    };
  }

  private errorText(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
