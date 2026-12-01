import * as L from 'leaflet';
import { AlertController, ToastController } from '@ionic/angular';
import { firstValueFrom, of } from 'rxjs';
import { TrailSourceType } from '@trailence/model/dto/trail';
import { TrailCollectionService } from '@trailence/services/database/trail-collection.service';
import { SavedDestination, SavedDestinationsService } from '@trailence/services/rastrox/saved-destinations.service';
import { RastroxTripPlace, RastroxTripPlanningService, RastroxTripRoute } from '@trailence/services/rastrox/rastrox-trip-planning.service';
import { importGpx } from '@trailence/services/functions/import';
import Trailence from '@trailence/services/trailence.service';
import { MapTool, MapToolContext } from './tool.interface';

export class RastroxTripPlannerTool extends MapTool {

  private routeLayers: L.Layer[] = [];
  private placeMarkers: L.Layer[] = [];
  private tripOrigin?: {latitude: number; longitude: number};
  private tripDestination?: {latitude: number; longitude: number};
  private baselineRoute?: RastroxTripRoute;

  constructor() {
    super();
    this.icon = 'map';
    this.label = 'Planificar viaje y descubrir lugares';
    this.visible = (ctx: MapToolContext) => ctx.injector.get(RastroxTripPlanningService).isSupported();
    this.execute = (ctx: MapToolContext) => {
      void this.plan(ctx).catch(error => this.notify(
        ctx,
        error instanceof Error ? error.message : String(error),
        'danger',
      ));
      return of(true);
    };
  }

  private async plan(ctx: MapToolContext): Promise<void> {
    const service = ctx.injector.get(RastroxTripPlanningService);
    const status = await service.credentialStatus();
    const settings = service.getSettings();
    const input = await ctx.injector.get(AlertController).create({
      header: 'Planificar un viaje',
      message: [
        'Ingresá el origen y el destino. RastroX buscará rutas alternativas, lugares de interés, naturaleza, playas, patrimonio y restaurantes cercanos al camino y al destino.',
        'Origen sugerido: Oberá, Misiones. Podés cambiarlo.',
        '',
        'Rutas: HeiGIT si configuraste una clave; OSRM público como respaldo de bajo volumen.',
        'POI: OpenStreetMap / Overpass. Investigación web: Tavily si está configurado. Priorización: IA con cambio automático de proveedor.',
        'Claves configuradas: ' + [status.openRouteServiceConfigured && 'HeiGIT', status.tavilyConfigured && 'Tavily',
          status.openRouterConfigured && 'OpenRouter', status.geminiConfigured && 'Gemini',
          status.groqConfigured && 'Groq', status.cerebrasConfigured && 'Cerebras',
          status.deepSeekConfigured && 'DeepSeek', status.openAiConfigured && 'OpenAI'].filter(Boolean).join(', '),
      ].join('<br>'),
      inputs: [
        {name: 'origin', type: 'text', value: 'Oberá, Misiones, Argentina', placeholder: 'Origen'},
        {name: 'destination', type: 'text', placeholder: 'Destino (ej. Bombinhas, Santa Catarina, Brasil)'},
      ],
      buttons: [
        {text: 'Cancelar', role: 'cancel'},
        {text: 'Continuar', role: 'confirm'},
      ],
    });
    await input.present();
    const inputResult = await input.onDidDismiss();
    if (inputResult.role !== 'confirm') return;
    const values = (inputResult.data?.values ?? {}) as Record<string, string>;
    const originText = (values['origin'] ?? '').trim();
    const destinationText = (values['destination'] ?? '').trim();
    if (!originText || !destinationText) throw new Error('Ingresá el origen y el destino.');

    const consent = await ctx.injector.get(AlertController).create({
      header: 'Consulta online para planificar',
      message: [
        'Para encontrar rutas y recomendaciones, RastroX enviará el origen y destino a los servicios de geocodificación y ruteo, consultará objetos cercanos en OpenStreetMap y, si configuraste esos proveedores, enviará los nombres de origen/destino y una lista de lugares candidatos a Tavily y a la IA elegida.',
        'No se enviarán tus rutas privadas, reseñas personales ni la base local de destinos. No se copiarán valoraciones de Google Maps.',
        'Las distancias de un lugar al corredor se estiman en línea recta; el desvío real debe calcularse para cada lugar.',
      ].join('<br>'),
      buttons: [
        {text: 'Cancelar', role: 'cancel'},
        {text: 'Buscar y calcular', role: 'confirm'},
      ],
    });
    await consent.present();
    const consentResult = await consent.onDidDismiss();
    if (consentResult.role !== 'confirm') return;

    await this.notify(ctx, 'Buscando origen y destino…', 'primary', 2500);
    const origin = await service.geocode(originText);
    const destination = await service.geocode(destinationText);
    await this.notify(ctx, 'Calculando rutas alternativas…', 'primary', 2500);
    const routes = await service.calculateDrivingRoutes(origin.point, destination.point, 3);
    this.tripOrigin = origin.point;
    this.tripDestination = destination.point;
    this.baselineRoute = routes[0];
    this.drawRoutes(ctx.map, routes);

    await this.notify(ctx, 'Buscando atractivos y restaurantes a lo largo de las rutas…', 'primary', 2500);
    const places = await service.findPlacesAlongRoutes(routes, destination.point);
    let webSources: {title: string; url: string; content: string; score?: number}[] = [];
    if (settings.useWebResearch && status.tavilyConfigured) {
      try {
        webSources = await service.searchWeb(
          'Lugares turísticos imperdibles, playas, cascadas, parques naturales, miradores, patrimonio y restaurantes destacados entre ' +
          origin.label + ' y ' + destination.label + '. Buscar también atractivos que justifiquen un desvío y sitios cerca del destino. Incluir localidad y fuentes.',
        );
      } catch (error) {
        await this.notify(ctx, 'Tavily no respondió o agotó su cuota; continúo con OpenStreetMap. ' +
          (error instanceof Error ? error.message : String(error)), 'warning', 5000);
      }
    }

    let recommendations = '';
    let providerLabel = 'orden local por cercanía y categoría';
    if (settings.useAiRanking && (status.openRouterConfigured || status.geminiConfigured ||
      status.groqConfigured || status.cerebrasConfigured || status.deepSeekConfigured || status.openAiConfigured)) {
      try {
        const result = await service.rankPlacesWithAi(origin.label, destination.label, routes, places, webSources);
        recommendations = result.text;
        providerLabel = result.provider;
      } catch (error) {
        recommendations = 'La IA no está disponible ahora (sin saldo, cuota o respuesta). Se muestra el inventario OpenStreetMap sin ranking de IA. ' +
          (error instanceof Error ? error.message : String(error));
      }
    } else {
      recommendations = 'No hay proveedor de IA configurado. Los lugares se ordenan localmente por categoría y cercanía al corredor; podés configurar proveedores gratuitos o de pago en “Configurar APIs de viaje”.';
    }

    this.drawPlaces(ctx, places);
    await this.showResults(ctx, origin.label, destination.label, routes, places, recommendations, providerLabel, webSources);
  }

  private drawRoutes(map: L.Map, routes: RastroxTripRoute[]): void {
    this.clearLayers();
    routes.forEach((route, index) => {
      const coordinates = route.geometry.coordinates.map(coord => [coord[1], coord[0]] as L.LatLngTuple);
      const line = L.polyline(coordinates, {
        color: index === 0 ? '#1667d9' : index === 1 ? '#d97706' : '#0f766e',
        weight: index === 0 ? 6 : 4,
        opacity: index === 0 ? 0.9 : 0.65,
        dashArray: index === 0 ? undefined : '8 7',
      });
      line.bindTooltip(route.label + ' · ' + (route.distanceMeters / 1000).toFixed(1) + ' km');
      line.addTo(map);
      this.routeLayers.push(line);
    });
    const group = L.featureGroup(this.routeLayers.filter(layer => layer instanceof L.Polyline));
    if (group.getLayers().length > 0) map.fitBounds(group.getBounds().pad(0.08));
  }

  private drawPlaces(ctx: MapToolContext, places: RastroxTripPlace[]): void {
    for (const place of places) {
      const marker = L.circleMarker([place.latitude, place.longitude], {
        radius: 6,
        color: '#7c3aed',
        weight: 2,
        fillOpacity: 0.85,
      });
      marker.bindTooltip(place.name);
      marker.on('click', () => void this.showPlace(ctx, place));
      marker.addTo(ctx.map);
      this.placeMarkers.push(marker);
    }
  }

  private async showPlace(ctx: MapToolContext, place: RastroxTripPlace): Promise<void> {
    const message = [
      place.category,
      place.description,
      place.locality ? 'Localidad: ' + place.locality : undefined,
      'A ' + place.directDistanceFromRouteKm.toFixed(1) + ' km en línea recta del corredor de ruta (no es el desvío por carretera).',
      place.website ? 'Web: ' + place.website : undefined,
      place.wikipedia ? 'Wikipedia: ' + place.wikipedia : undefined,
      'Fuente: OpenStreetMap · ' + place.osmType + '/' + place.osmId,
    ].filter(Boolean).map(value => this.escapeHtml(String(value))).join('<br>');
    const alert = await ctx.injector.get(AlertController).create({
      header: this.escapeHtml(place.name),
      message,
      buttons: [
        {text: 'Cerrar', role: 'cancel'},
        {text: 'Abrir Google Maps', role: 'google'},
        {text: 'Guardar en Mis destinos', role: 'save'},
        {text: 'Calcular desvío por carretera', role: 'detour'},
      ],
    });
    await alert.present();
    const result = await alert.onDidDismiss();
    if (result.role === 'save') await this.savePlace(ctx, place);
    if (result.role === 'google') {
      const query = [place.name, place.locality].filter(Boolean).join(', ');
      const url = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);
      await Trailence.openLink({link: url});
    }
    if (result.role === 'detour') await this.calculateAndShowDetour(ctx, place);
  }

  private async calculateAndShowDetour(ctx: MapToolContext, place: RastroxTripPlace): Promise<void> {
    if (!this.tripOrigin || !this.tripDestination || !this.baselineRoute) {
      throw new Error('Primero calculá un viaje para poder medir el desvío.');
    }
    await this.notify(ctx, 'Calculando la ruta por carretera que pasa por ' + place.name + '…', 'primary', 3000);
    const detour = await ctx.injector.get(RastroxTripPlanningService).calculateDetour(
      this.tripOrigin,
      this.tripDestination,
      {latitude: place.latitude, longitude: place.longitude},
    );
    const line = L.polyline(
      detour.geometry.coordinates.map(coord => [coord[1], coord[0]] as L.LatLngTuple),
      {color: '#a21caf', weight: 6, opacity: 0.95, dashArray: '6 5'},
    ).bindTooltip('Desvío por ' + place.name);
    line.addTo(ctx.map);
    this.routeLayers.push(line);
    const differenceKm = (detour.distanceMeters - this.baselineRoute.distanceMeters) / 1000;
    const differenceMinutes = (detour.durationSeconds - this.baselineRoute.durationSeconds) / 60;
    const differenceText = differenceKm >= 0
      ? 'El desvío agrega aproximadamente ' + differenceKm.toFixed(1) + ' km y ' + Math.round(differenceMinutes) + ' min.'
      : 'La variante por este sitio es ' + Math.abs(differenceKm).toFixed(1) + ' km más corta y ' +
        Math.abs(Math.round(differenceMinutes)) + ' min ' + (differenceMinutes < 0 ? 'más rápida' : 'más lenta') + ' que la ruta principal.';
    const alert = await ctx.injector.get(AlertController).create({
      header: 'Desvío por ' + this.escapeHtml(place.name),
      message: [
        '<b>Ruta por el atractivo:</b> ' + (detour.distanceMeters / 1000).toFixed(1) + ' km · ' + this.formatDuration(detour.durationSeconds),
        '<b>Ruta principal:</b> ' + (this.baselineRoute.distanceMeters / 1000).toFixed(1) + ' km · ' + this.formatDuration(this.baselineRoute.durationSeconds),
        '<b>Diferencia:</b> ' + differenceText,
        '<br>Fuente: ' + this.escapeHtml(detour.source) + '. Es un cálculo de ruta, pero verificá el acceso real al lugar, horarios, estado de caminos y condiciones locales.',
      ].join('<br>'),
      buttons: [
        {text: 'Cerrar', role: 'cancel'},
        {text: 'Guardar variante con desvío', role: 'confirm'},
      ],
    });
    await alert.present();
    const result = await alert.onDidDismiss();
    if (result.role === 'confirm') {
      await this.saveRoute(ctx, {...detour, label: 'Desvío por ' + place.name});
    }
  }

  private async savePlace(ctx: MapToolContext, place: RastroxTripPlace): Promise<void> {
    const now = Date.now();
    const saved: SavedDestination = {
      id: this.newId(),
      name: place.name.slice(0, 120),
      description: [place.description, 'Importado desde planificación de viaje con datos de OpenStreetMap.'].filter(Boolean).join(' · ').slice(0, 10000),
      latitude: place.latitude,
      longitude: place.longitude,
      createdAt: now,
      updatedAt: now,
      source: 'import',
      category: this.mapCategory(place),
      geography: {localityName: place.locality},
      activities: this.mapActivities(place),
      sourceUrl: place.website ?? 'https://www.openstreetmap.org/' + place.osmType + '/' + place.osmId,
      access: 'unknown',
      verification: 'community',
    };
    await firstValueFrom(ctx.injector.get(SavedDestinationsService).save(saved));
    await this.notify(ctx, 'Lugar guardado en Mis destinos.', 'success');
  }

  private async showResults(
    ctx: MapToolContext,
    origin: string,
    destination: string,
    routes: RastroxTripRoute[],
    places: RastroxTripPlace[],
    recommendations: string,
    provider: string,
    webSources: {title: string; url: string; content: string; score?: number}[],
  ): Promise<void> {
    const routeText = routes.map((route, index) =>
      (index + 1) + '. ' + route.label + ': ' +
      (route.distanceMeters / 1000).toFixed(1) + ' km · ' +
      this.formatDuration(route.durationSeconds) + ' · ' + route.source
    ).join('<br>');
    const rankedPlaces = [...places].sort((a, b) =>
      this.categoryPriority(b.category) - this.categoryPriority(a.category) ||
      a.directDistanceFromRouteKm - b.directDistanceFromRouteKm
    );
    const placeText = rankedPlaces.slice(0, 14).map(place =>
      '• ' + this.escapeHtml(place.name) + ' (' + this.escapeHtml(place.category) + ')' +
      ' · ' + place.directDistanceFromRouteKm.toFixed(1) + ' km en línea recta del corredor' +
      (place.locality ? ' · ' + this.escapeHtml(place.locality) : '')
    ).join('<br>');
    const sourcesText = webSources.slice(0, 6).map(source =>
      this.escapeHtml(source.title) + ' · ' + this.escapeHtml(source.url)
    ).join('<br>');
    const message = [
      '<b>Origen:</b> ' + this.escapeHtml(origin),
      '<b>Destino:</b> ' + this.escapeHtml(destination),
      '<br><b>Rutas:</b><br>' + routeText,
      '<br><b>Lugares detectados:</b><br>' + (placeText || 'No se detectaron POI cercanos en OpenStreetMap.'),
      '<br><b>Investigación y recomendaciones (' + this.escapeHtml(provider) + '):</b><br>' + this.escapeHtml(recommendations).replace(/\n/g, '<br>'),
      sourcesText ? '<br><b>Fuentes web adicionales:</b><br>' + sourcesText : '',
      '<br><i>Importante: la distancia de los POI se calcula en línea recta al corredor. El desvío real por carretera y el estado de acceso deben verificarse antes de visitar.</i>',
    ].join('<br>');
    const alert = await ctx.injector.get(AlertController).create({
      header: 'Resultado de planificación',
      message,
      buttons: [
        {text: 'Cerrar', role: 'cancel'},
        {text: 'Guardar una ruta', role: 'confirm'},
      ],
    });
    await alert.present();
    const result = await alert.onDidDismiss();
    if (result.role !== 'confirm') return;
    await this.chooseAndSaveRoute(ctx, routes);
  }

  private async chooseAndSaveRoute(ctx: MapToolContext, routes: RastroxTripRoute[]): Promise<void> {
    let selected = routes[0];
    const alert = await ctx.injector.get(AlertController).create({
      header: 'Elegir ruta para guardar',
      inputs: routes.map((route, index) => ({
        type: 'radio' as const,
        label: route.label + ' · ' + (route.distanceMeters / 1000).toFixed(1) + ' km · ' + this.formatDuration(route.durationSeconds),
        value: route.id,
        checked: index === 0,
      })),
      buttons: [
        {text: 'Cancelar', role: 'cancel'},
        {text: 'Guardar ruta', role: 'confirm', handler: (value: string) => { selected = routes.find(route => route.id === value) ?? routes[0]; }},
      ],
    });
    await alert.present();
    const result = await alert.onDidDismiss();
    if (result.role !== 'confirm') return;
    await this.saveRoute(ctx, selected);
  }

  private async saveRoute(ctx: MapToolContext, route: RastroxTripRoute): Promise<void> {
    const collection = await firstValueFrom(ctx.injector.get(TrailCollectionService).getMyTrails$());
    if (!collection) throw new Error('No se encontró la colección local Mis recorridos.');
    const name = 'Viaje · ' + route.label + ' · ' + new Date().toLocaleDateString();
    const gpx = this.routeToGpx(route, name);
    const imported = importGpx(
      ctx.injector,
      gpx,
      collection.getContentOwner(),
      collection.uuid,
      undefined,
      TrailSourceType.FILE_IMPORT,
      'RastroX planificador · ' + route.source + ' · geometría de ruta online',
      Date.now(),
    );
    if (imported.length === 0) throw new Error('No se pudo convertir la ruta seleccionada a GPX.');
    await Promise.all(imported.map(item => item.allDone));
    await this.notify(ctx, 'Ruta guardada en Mis recorridos. Para usarla offline, descargá también los mapas del corredor y verificá la cobertura BRouter.', 'success', 9000);
  }

  private routeToGpx(route: RastroxTripRoute, name: string): string {
    const points = route.geometry.coordinates.map(([longitude, latitude]) =>
      '<trkpt lat="' + latitude.toFixed(7) + '" lon="' + longitude.toFixed(7) + '"></trkpt>'
    ).join('');
    return '<?xml version="1.0" encoding="UTF-8"?>' +
      '<gpx version="1.1" creator="RastroX" xmlns="http://www.topografix.com/GPX/1/1">' +
      '<metadata><name>' + this.escapeXml(name) + '</name><desc>' +
      this.escapeXml('Distancia calculada: ' + (route.distanceMeters / 1000).toFixed(1) + ' km. ' + route.source) +
      '</desc><link href="https://www.openstreetmap.org/copyright"/></metadata>' +
      '<trk><name>' + this.escapeXml(name) + '</name><type>driving</type><trkseg>' + points +
      '</trkseg></trk></gpx>';
  }

  private mapCategory(place: RastroxTripPlace): SavedDestination['category'] {
    const t = place.tags;
    if (t['natural'] === 'waterfall') return 'waterfall';
    if (t['natural'] === 'beach' || t['leisure'] === 'beach_resort') return 'beach';
    if (t['tourism'] === 'camp_site') return 'camping';
    if (t['tourism'] === 'museum' || t['historic'] === 'museum') return 'museum';
    if (t['historic']) return 'heritage';
    if (t['leisure'] === 'nature_reserve' || t['boundary'] === 'protected_area') return 'nature-reserve';
    if (t['tourism'] === 'viewpoint') return 'viewpoint';
    if (t['amenity'] === 'restaurant') return 'general';
    return 'recreation';
  }

  private mapActivities(place: RastroxTripPlace): string[] {
    const t = place.tags;
    const activities = ['visiting', 'photography'];
    if (t['natural'] || t['leisure'] === 'nature_reserve') activities.push('nature', 'hiking');
    if (t['natural'] === 'beach' || t['leisure'] === 'beach_resort') activities.push('swimming', 'beach');
    if (t['tourism'] === 'museum' || t['historic']) activities.push('heritage', 'history');
    if (t['amenity'] === 'restaurant') activities.push('gastronomy');
    if (t['tourism'] === 'camp_site') activities.push('camping');
    return activities;
  }

  private categoryPriority(category: string): number {
    if (/waterfall|beach|nature_reserve|attraction|viewpoint|museum|theme_park|camp_site/i.test(category)) return 5;
    if (/historic|park|zoo|aquarium|gallery|monument/i.test(category)) return 4;
    if (/restaurant|cafe|food/i.test(category)) return 3;
    return 1;
  }

  private formatDuration(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds <= 0) return 'tiempo no disponible';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.round((seconds % 3600) / 60);
    return hours + ' h ' + minutes + ' min';
  }

  private newId(): string {
    return 'rastrox-trip-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }

  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[char] ?? char));
  }

  private escapeXml(value: string): string {
    return this.escapeHtml(value);
  }

  private clearLayers(): void {
    for (const layer of [...this.routeLayers, ...this.placeMarkers]) layer.remove();
    this.routeLayers = [];
    this.placeMarkers = [];
  }

  private async notify(
    ctx: MapToolContext,
    message: string,
    color: 'primary' | 'success' | 'warning' | 'danger',
    duration = 5500,
  ): Promise<void> {
    const toast = await ctx.injector.get(ToastController).create({message, color, duration, position: 'bottom'});
    await toast.present();
  }

}
