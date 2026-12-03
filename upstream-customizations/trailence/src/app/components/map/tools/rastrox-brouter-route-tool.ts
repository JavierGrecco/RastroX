import * as L from 'leaflet';
import { AlertController, ToastController } from '@ionic/angular';
import { firstValueFrom, of } from 'rxjs';
import { TrailActivity } from '@trailence/model/dto/trail-activity';
import { TrailSourceType } from '@trailence/model/dto/trail';
import { TrailCollectionService } from '@trailence/services/database/trail-collection.service';
import { importGpx } from '@trailence/services/functions/import';
import { convertBRouterGeoJsonToGpx } from '@trailence/utils/formats/rastrox-brouter-gpx';
import { RastroxBRouterProfile, RastroxBRouterRegion, RastroxBRouterService } from '@trailence/services/rastrox/rastrox-brouter.service';
import { RastroxNavigationService } from '@trailence/services/rastrox/rastrox-navigation.service';
import { MapTool, MapToolContext } from './tool.interface';

export class RastroxBRouterRouteTool extends MapTool {

  private routeLayer?: L.GeoJSON;

  constructor() {
    super();
    this.icon = 'route';
    this.label = 'Calcular ruta offline';
    this.visible = (ctx: MapToolContext) => ctx.injector.get(RastroxBRouterService).isSupported();
    this.execute = (ctx: MapToolContext) => {
      void this.calculateOnMap(ctx).catch(error => this.notify(
        ctx,
        'No se pudo calcular la ruta offline: ' + (error instanceof Error ? error.message : String(error)),
        'danger',
      ));
      return of(true);
    };
  }

  private async calculateOnMap(ctx: MapToolContext): Promise<void> {
    const router = ctx.injector.get(RastroxBRouterService);
    const status = await router.getStatus();
    if (!status || status.regions.length === 0) {
      await this.notify(ctx, 'No hay regiones BRouter instaladas. Importá primero un paquete regional .rd5.', 'warning');
      return;
    }

    const region = await this.chooseRegion(ctx, status.regions);
    if (!region) return;
    const profile = await this.chooseProfile(ctx, status.profiles);
    if (!profile) return;

    await this.notify(ctx, 'Tocá en el mapa el punto de inicio de la ruta.', 'primary');
    const start = await this.nextMapPoint(ctx.map);
    await this.notify(ctx, 'Inicio marcado. Ahora tocá el destino.', 'primary');
    const end = await this.nextMapPoint(ctx.map);

    if (start.distanceTo(end) < 20) {
      await this.notify(ctx, 'El inicio y el destino están demasiado cerca.', 'warning');
      return;
    }

    await this.notify(ctx, 'Calculando con datos offline de ' + region.name + '…', 'primary');
    const result = await router.calculateRoute({
      startLat: start.lat,
      startLon: start.lng,
      endLat: end.lat,
      endLon: end.lng,
      regionId: region.id,
      profile,
      timeoutSeconds: 45,
    });

    const featureCollection = JSON.parse(result.geojson);
    if (this.routeLayer) ctx.map.removeLayer(this.routeLayer);
    this.routeLayer = L.geoJSON(featureCollection, {
      style: () => ({color: '#1769aa', weight: 5, opacity: 0.9}),
    }).addTo(ctx.map);

    const bounds = this.routeLayer.getBounds();
    if (bounds.isValid()) ctx.map.fitBounds(bounds.pad(0.12));

    const distanceKm = (result.distanceMeters / 1000).toFixed(1);
    const message = 'Ruta calculada: ' + distanceKm + ' km, +' +
      Math.round(result.ascentMeters) + ' m, perfil ' + result.profile +
      ', región ' + result.regionName + ', datos ' + result.dataDate + '.';
    await this.notify(ctx, message, 'success', 8000);

    if (await this.confirmStartNavigation(ctx)) {
      const segments = this.geoJsonToNavigationSegments(result.geojson);
      if (segments.length === 0) throw new Error('BRouter no devolvió una geometría válida para navegar.');
      await ctx.injector.get(RastroxNavigationService).startRoute(
        'Ruta BRouter · ' + result.regionName,
        segments,
        result.turnHints ?? [],
        {activityType: profile === 'trekking' ? 'walking' : 'cycling'},
      );
      await this.notify(ctx, 'Navegación iniciada. RastroX seguirá los giros calculados por BRouter y anunciará las maniobras con la voz seleccionada.', 'success', 9000);
    }

    if (await this.confirmSave(ctx)) {
      await this.saveRoute(ctx, result, profile);
    }
  }

  private async confirmStartNavigation(ctx: MapToolContext): Promise<boolean> {
    const alert = await ctx.injector.get(AlertController).create({
      header: 'Iniciar navegación giro a giro',
      message: 'BRouter generó las maniobras de esta ruta. ¿Querés iniciar ahora el seguimiento GPS con indicaciones por voz?',
      buttons: [
        {text: 'Seguir después', role: 'cancel'},
        {text: 'Iniciar navegación', role: 'confirm'},
      ],
    });
    await alert.present();
    const dismissed = await alert.onDidDismiss();
    return dismissed.role === 'confirm';
  }

  private geoJsonToNavigationSegments(source: string): Array<Array<{lat: number; lng: number}>> {
    const parsed = JSON.parse(source) as {
      type?: string;
      features?: Array<{geometry?: {type?: string; coordinates?: unknown}}>;
      geometry?: {type?: string; coordinates?: unknown};
    };
    const geometries = parsed.type === 'FeatureCollection'
      ? (parsed.features ?? []).map(feature => feature.geometry).filter(Boolean) as Array<{type?: string; coordinates?: unknown}>
      : [parsed.geometry ?? parsed as {type?: string; coordinates?: unknown}];

    const segments: Array<Array<{lat: number; lng: number}>> = [];
    const addLine = (coordinates: unknown): void => {
      if (!Array.isArray(coordinates)) return;
      const points = coordinates
        .filter((coordinate): coordinate is number[] => {
          return Array.isArray(coordinate) && coordinate.length >= 2 &&
            Number.isFinite(coordinate[0]) && Number.isFinite(coordinate[1]) &&
            Math.abs(coordinate[1]) <= 90 && Math.abs(coordinate[0]) <= 180;
        })
        .map(coordinate => ({lat: coordinate[1], lng: coordinate[0]}));
      if (points.length >= 2) segments.push(points);
    };

    for (const geometry of geometries) {
      if (geometry?.type === 'LineString') {
        addLine(geometry.coordinates);
      } else if (geometry?.type === 'MultiLineString' && Array.isArray(geometry.coordinates)) {
        for (const line of geometry.coordinates) addLine(line);
      }
    }
    return segments;
  }

  private async confirmSave(ctx: MapToolContext): Promise<boolean> {
    const alert = await ctx.injector.get(AlertController).create({
      header: 'Guardar recorrido',
      message: '¿Querés guardar esta ruta en Mis recorridos para editarla y exportarla después?',
      buttons: [
        {text: 'Solo previsualizar', role: 'cancel'},
        {text: 'Guardar en Mis recorridos', role: 'confirm'},
      ],
    });
    await alert.present();
    const dismissed = await alert.onDidDismiss();
    return dismissed.role === 'confirm';
  }

  private async saveRoute(
    ctx: MapToolContext,
    result: Awaited<ReturnType<RastroxBRouterService['calculateRoute']>>,
    profile: RastroxBRouterProfile,
  ): Promise<void> {
    const collection = await firstValueFrom(ctx.injector.get(TrailCollectionService).getMyTrails$());
    if (!collection) throw new Error('No se encontró la colección local Mis recorridos.');

    const activities: Record<RastroxBRouterProfile, TrailActivity> = {
      trekking: TrailActivity.HIKING,
      fastbike: TrailActivity.ROAD_BIKING,
      gravel: TrailActivity.GRAVEL_BIKING,
      mtb: TrailActivity.MOUNTAIN_BIKING,
    };
    const name = 'Ruta BRouter · ' + result.regionName;
    const description = [
      'Calculada localmente con BRouter ' + result.engineVersion,
      'Perfil: ' + profile,
      'Región: ' + result.regionName,
      'Datos OSM: ' + result.dataDate,
      'Distancia: ' + (result.distanceMeters / 1000).toFixed(2) + ' km',
      'Ascenso estimado: ' + Math.round(result.ascentMeters) + ' m',
      result.attribution,
    ].join(' · ');
    const gpx = convertBRouterGeoJsonToGpx(result.geojson, {
      name,
      description,
      activity: activities[profile],
    });
    const source = 'RastroX BRouter ' + result.engineVersion + ' · ' +
      result.regionName + ' · OSM ' + result.dataDate + ' · ' + result.attribution;
    const imported = importGpx(
      ctx.injector,
      gpx,
      collection.getContentOwner(),
      collection.uuid,
      undefined,
      TrailSourceType.FILE_IMPORT,
      source,
      Date.now(),
    );
    if (imported.length === 0) throw new Error('BRouter no devolvió un recorrido GPX importable.');
    await Promise.all(imported.map(item => item.allDone));
    await this.notify(ctx, 'Ruta guardada en Mis recorridos. Ya podés editarla y exportarla.', 'success', 9000);
  }

  private async chooseRegion(ctx: MapToolContext, regions: RastroxBRouterRegion[]): Promise<RastroxBRouterRegion | undefined> {
    if (regions.length === 1) return regions[0];
    let selectedId = regions[0].id;
    const alert = await ctx.injector.get(AlertController).create({
      header: 'Elegir región offline',
      inputs: regions.map((region, index) => ({
        type: 'radio' as const,
        label: region.name + ' · datos ' + region.dataDate,
        value: region.id,
        checked: index === 0,
      })),
      buttons: [
        {text: 'Cancelar', role: 'cancel'},
        {text: 'Usar región', role: 'confirm', handler: (value: string) => { selectedId = value; }},
      ],
    });
    await alert.present();
    const dismissed = await alert.onDidDismiss();
    if (dismissed.role !== 'confirm') return undefined;
    return regions.find(region => region.id === selectedId);
  }

  private async chooseProfile(ctx: MapToolContext, profiles: RastroxBRouterProfile[]): Promise<RastroxBRouterProfile | undefined> {
    if (profiles.length === 0) {
      await this.notify(ctx, 'No hay perfiles BRouter instalados.', 'danger');
      return undefined;
    }
    if (profiles.length === 1) return profiles[0];
    let selectedProfile = profiles[0];
    const labels: Record<RastroxBRouterProfile, string> = {
      trekking: 'Trekking',
      fastbike: 'Bicicleta de ruta',
      gravel: 'Gravel',
      mtb: 'Mountain bike',
    };
    const alert = await ctx.injector.get(AlertController).create({
      header: 'Perfil de cálculo',
      inputs: profiles.map((profile, index) => ({
        type: 'radio' as const,
        label: labels[profile],
        value: profile,
        checked: index === 0,
      })),
      buttons: [
        {text: 'Cancelar', role: 'cancel'},
        {text: 'Calcular', role: 'confirm', handler: (value: RastroxBRouterProfile) => { selectedProfile = value; }},
      ],
    });
    await alert.present();
    const dismissed = await alert.onDidDismiss();
    if (dismissed.role !== 'confirm') return undefined;
    return profiles.find(profile => profile === selectedProfile);
  }

  private nextMapPoint(map: L.Map): Promise<L.LatLng> {
    return new Promise(resolve => map.once('click', (event: L.LeafletMouseEvent) => resolve(event.latlng)));
  }

  private async notify(
    ctx: MapToolContext,
    message: string,
    color: 'primary' | 'success' | 'warning' | 'danger',
    duration = 6000,
  ): Promise<void> {
    const toast = await ctx.injector.get(ToastController).create({
      message,
      color,
      duration,
      position: 'bottom',
    });
    await toast.present();
  }

}
