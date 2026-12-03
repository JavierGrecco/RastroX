import { ChangeDetectionStrategy, Component, Injector, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import {
  AlertController, IonBadge, IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle,
  IonCheckbox, IonContent, IonInput, IonItem, IonLabel, IonList, IonIcon, IonSelect, IonSelectOption, IonSpinner,
  IonTextarea, IonText,
} from '@ionic/angular';
import { BehaviorSubject } from 'rxjs';
import { HeaderComponent } from '@trailence/components/header/header.component';
import { MapComponent } from '@trailence/components/map/map.component';
import { MapElement } from '@trailence/components/map/map-element';
import { RastroxGeoPoint, RastroxTripPlace, RastroxTripPlanningService, RastroxTripRoute } from '@trailence/services/rastrox/rastrox-trip-planning.service';
import { SavedDestination, SavedDestinationsService } from '@trailence/services/rastrox/saved-destinations.service';
import { TrailCollectionService } from '@trailence/services/database/trail-collection.service';
import { TrailSourceType } from '@trailence/model/dto/trail';
import { importGpx } from '@trailence/services/functions/import';
import { firstValueFrom } from 'rxjs';
import { RastroxNavigationService } from '@trailence/services/rastrox/rastrox-navigation.service';
import { RastroxOfflineReadinessReport, RastroxOfflineReadinessService } from '@trailence/services/rastrox/rastrox-offline-readiness.service';
import { RastroxRouteCoordinate } from '@trailence/services/rastrox/rastrox-offline-readiness.utils';
import { GeolocationService } from '@trailence/services/geolocation/geolocation.service';
import { RastroxBRouterProfile, RastroxBRouterService } from '@trailence/services/rastrox/rastrox-brouter.service';

class TripRouteMapElement implements MapElement {
  public readonly bounds: L.LatLngBounds;
  public highlighted = false;
  private readonly layer: L.Polyline;
  constructor(route: RastroxTripRoute, color: string, highlighted = false) {
    const coords = route.geometry.coordinates.map(point => [point[1], point[0]] as L.LatLngTuple);
    this.layer = L.polyline(coords, {color, weight: highlighted ? 6 : 4, opacity: highlighted ? 0.95 : 0.55, dashArray: highlighted ? undefined : '8 7'});
    this.layer.bindTooltip(route.label);
    this.bounds = this.layer.getBounds();
    this.highlighted = highlighted;
  }
  addTo(map: L.Map): void { this.layer.addTo(map); }
  remove(): void { this.layer.remove(); }
  bringToFront(): void { this.layer.bringToFront(); }
}

class TripPlaceMapElement implements MapElement {
  public readonly bounds: L.LatLngBounds;
  public highlighted = false;
  private readonly marker: L.CircleMarker;
  constructor(place: RastroxTripPlace) {
    this.marker = L.circleMarker([place.latitude, place.longitude], {radius: 6, color: '#7c3aed', fillOpacity: 0.85, weight: 2});
    this.marker.bindTooltip(place.name);
    this.bounds = L.latLngBounds([place.latitude, place.longitude], [place.latitude, place.longitude]);
  }
  addTo(map: L.Map): void { this.marker.addTo(map); }
  remove(): void { this.marker.remove(); }
  bringToFront(): void { this.marker.setStyle({weight: this.highlighted ? 4 : 2}); }
}

@Component({
  selector: 'app-rastrox-trips',
  templateUrl: './rastrox-trips.page.html',
  styleUrl: './rastrox-trips.page.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    FormsModule, HeaderComponent, MapComponent,
    IonCheckbox, IonContent, IonInput, IonButton, IonItem, IonLabel, IonList, IonSelect, IonSelectOption,
    IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonBadge, IonIcon, IonSpinner, IonTextarea, IonText,
  ],
})
export class RastroxTripsPage {
  @ViewChild(MapComponent) private map?: MapComponent;
  public originText = 'Oberá, Misiones, Argentina';
  public destinationText = '';
  public travelMode: 'driving-car' | 'cycling-regular' | 'foot-walking' | 'kayak' = 'driving-car';
  private plannedTravelMode?: 'driving-car' | 'cycling-regular' | 'foot-walking';
  public confirmedExternalSearch = false;
  public loading = false;
  public error = '';
  public statusText = '';
  public routes: RastroxTripRoute[] = [];
  public places: RastroxTripPlace[] = [];
  public filteredPlaces: RastroxTripPlace[] = [];
  public selectedRouteId = '';
  public selectedPlaceCategory = '';
  public placeSearch = '';
  public recommendations = '';
  public providerUsed = '';
  public webSources: {title: string; url: string; content: string; score?: number}[] = [];
  public selectedDetour?: RastroxTripRoute;
  public detourPlace?: RastroxTripPlace;
  public offlineCheckLoading = false;
  public offlineReadiness?: RastroxOfflineReadinessReport;
  private savedRouteId = '';
  private readonly mapElementsSubject = new BehaviorSubject<MapElement[]>([]);
  public readonly routeElements$ = this.mapElementsSubject.asObservable();
  private origin?: RastroxGeoPoint;
  private destination?: RastroxGeoPoint;

  constructor(
    private readonly planning: RastroxTripPlanningService,
    private readonly destinations: SavedDestinationsService,
    private readonly collections: TrailCollectionService,
    private readonly injector: Injector,
    private readonly navigation: RastroxNavigationService,
    private readonly offlineReadinessService: RastroxOfflineReadinessService,
    private readonly geolocation: GeolocationService,
    private readonly alerts: AlertController,
    private readonly brouter: RastroxBRouterService,
  ) {}

  get selectedRoute(): RastroxTripRoute | undefined {
    return this.routes.find(route => route.id === this.selectedRouteId) ?? this.routes[0];
  }

  get selectedRouteIsSaved(): boolean {
    const route = this.selectedDetour ?? this.selectedRoute;
    return !!route && route.id === this.savedRouteId;
  }

  async plan(): Promise<void> {
    if (!this.confirmedExternalSearch) {
      this.error = 'Confirmá primero que aceptás enviar origen, destino y consultas de lugares a servicios online.';
      return;
    }
    if (!this.originText.trim() || !this.destinationText.trim()) {
      this.error = 'Ingresá un origen y un destino.';
      return;
    }
    if (this.travelMode === 'kayak') {
      this.error = 'Para kayak usá Iniciar GPS / Actividad → Kayak o seguí un track fluvial importado. RastroX no calcula recorridos de agua usando calles.';
      return;
    }
    this.loading = true;
    this.error = '';
    this.statusText = 'Buscando coordenadas de origen y destino…';
    this.routes = [];
    this.plannedTravelMode = undefined;
    this.places = [];
    this.filteredPlaces = [];
    this.recommendations = '';
    this.webSources = [];
    this.selectedDetour = undefined;
    this.detourPlace = undefined;
    this.savedRouteId = '';
    this.offlineReadiness = undefined;
    try {
      const [origin, destination] = await Promise.all([
        this.planning.geocode(this.originText),
        this.planning.geocode(this.destinationText),
      ]);
      this.origin = origin.point;
      this.destination = destination.point;
      this.statusText = this.travelMode === 'driving-car'
        ? 'Calculando rutas de conducción que respetan sentidos y restricciones viales…'
        : 'Calculando una ruta outdoor según el perfil de la actividad…';
      this.routes = this.travelMode === 'driving-car'
        ? await this.planning.calculateDrivingRoutes(origin.point, destination.point, 3)
        : await this.calculateOutdoorRoutes(origin.point, destination.point, this.travelMode);
      if (this.routes.length > 0) this.plannedTravelMode = this.travelMode;
      this.selectedRouteId = this.routes[0]?.id ?? '';
      this.statusText = 'Buscando atractivos, parques, playas, patrimonio y restaurantes…';
      try {
        this.places = await this.planning.findPlacesAlongRoutes(this.routes, destination.point);
      } catch (error) {
        this.places = [];
        this.error = 'No se pudieron consultar los puntos de interés ahora. Las rutas siguen disponibles. ' +
          (error instanceof Error ? error.message : String(error));
      }
      this.applyPlaceFilters();

      const settings = this.planning.getSettings();
      if (settings.useWebResearch) {
        this.statusText = 'Buscando fuentes y recomendaciones en la web…';
        try {
          this.webSources = await this.planning.searchWeb(
            'Lugares turísticos, playas, cascadas, reservas naturales, parques, miradores, patrimonio y restaurantes recomendados entre ' +
            origin.label + ' y ' + destination.label + '. Identificar sitios imperdibles que justifiquen desvíos y destinos cerca de la llegada. Incluir localidades y fuentes.',
          );
        } catch (error) {
          this.webSources = [];
          this.statusText = 'La búsqueda web no respondió o agotó cuota. Continúo con los datos abiertos de OpenStreetMap.';
        }
      }
      const status = await this.planning.credentialStatus();
      if (settings.useAiRanking && (
        status.openRouterConfigured || status.geminiConfigured || status.groqConfigured ||
        status.cerebrasConfigured || status.deepSeekConfigured || status.openAiConfigured
      )) {
        this.statusText = 'Comparando alternativas y priorizando paradas con IA…';
        try {
          const ranked = await this.planning.rankPlacesWithAi(origin.label, destination.label, this.routes, this.places, this.webSources);
          this.recommendations = ranked.text;
          this.providerUsed = ranked.provider;
        } catch (error) {
          this.recommendations = 'No respondió ningún proveedor configurado. Continúo con los lugares encontrados y su distancia aproximada al corredor. ' +
            (error instanceof Error ? error.message : String(error));
        }
      } else {
        this.recommendations = 'No hay proveedor de IA activo. Los lugares quedan ordenados localmente por categoría y proximidad al corredor.';
      }
      this.refreshMap();
      this.statusText = 'Planificación completa.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : String(error);
    } finally {
      this.loading = false;
    }
  }

  applyPlaceFilters(): void {
    const search = this.placeSearch.trim().toLocaleLowerCase('es');
    this.filteredPlaces = this.places.filter(place =>
      (!this.selectedPlaceCategory || place.category === this.selectedPlaceCategory) &&
      (!search || [place.name, place.description, place.category, place.locality].some(value => value?.toLocaleLowerCase('es').includes(search)))
    );
  }

  selectTravelMode(mode: 'driving-car' | 'cycling-regular' | 'foot-walking' | 'kayak'): void {
    this.travelMode = mode;
  }

  selectRoute(route: RastroxTripRoute): void {
    this.selectedRouteId = route.id;
    this.selectedDetour = undefined;
    this.detourPlace = undefined;
    this.savedRouteId = '';
    this.offlineReadiness = undefined;
    this.refreshMap();
  }

  async navigateToPlace(place: RastroxTripPlace): Promise<void> {
    const consent = await this.alerts.create({
      header: 'Navegar hasta ' + place.name,
      message: this.travelMode === 'driving-car'
        ? 'Se enviará tu posición GPS actual y el destino al motor de calles online (OpenRouteService u OSRM). Ese motor respeta sentidos de circulación y restricciones viales vigentes. La guía GPS y la voz continúan en el teléfono una vez cargada la ruta.'
        : 'La ruta se calculará con el perfil ' + this.travelMode + ': primero BRouter offline si hay una región instalada; si no, OpenRouteService. Se enviarán origen y destino al servicio online solo en ese último caso. La guía GPS conserva el orden inicio → fin.',
      buttons: [{text: 'Cancelar', role: 'cancel'}, {text: 'Compartir GPS y comenzar', role: 'confirm'}],
    });
    await consent.present();
    if ((await consent.onDidDismiss()).role !== 'confirm') return;
    this.loading = true;
    this.error = '';
    this.statusText = 'Obteniendo GPS y calculando ruta hasta ' + place.name + '…';
    try {
      const current = await this.geolocation.getCurrentPosition();
      const currentLatitude = current.l;
      const currentLongitude = current.n;
      if (typeof currentLatitude !== 'number' || !Number.isFinite(currentLatitude) ||
          typeof currentLongitude !== 'number' || !Number.isFinite(currentLongitude)) {
        throw new Error('No se pudo obtener una posición GPS válida.');
      }
      if (this.travelMode === 'kayak') throw new Error('Para kayak necesitás seguir un track fluvial; no se calcula una ruta por calles.');
      const currentPoint = {latitude: currentLatitude, longitude: currentLongitude};
      const routes = this.travelMode === 'driving-car'
        ? await this.planning.calculateDrivingRoutes(
            currentPoint, {latitude: place.latitude, longitude: place.longitude}, 1,
          )
        : await this.calculateOutdoorRoutes(
            currentPoint, {latitude: place.latitude, longitude: place.longitude}, this.travelMode, 1,
          );
      const route = routes[0];
      if (!route || route.geometry.coordinates.length < 2) throw new Error('El motor de rutas no devolvió una geometría válida hasta este lugar.');
      const points = route.geometry.coordinates.map(([longitude, latitude]) => ({lat: Number(latitude), lng: Number(longitude)}));
      await this.navigation.startRoute('Hacia ' + place.name, [points], route.turnHints ?? [], {activityType: this.activityTypeForTravelMode()});
      this.statusText = 'Navegación guiada iniciada hacia ' + place.name + '. ' +
        (route.turnHints?.length ? route.turnHints.length + ' indicaciones de giro cargadas.' :
          'El navegador complementará la ruta detectando los cambios de dirección de la geometría.');
    } catch (error) {
      this.error = error instanceof Error ? error.message : String(error);
      this.statusText = '';
    } finally {
      this.loading = false;
    }
  }

  async calculateDetour(place: RastroxTripPlace): Promise<void> {
    if (!this.origin || !this.destination || !this.selectedRoute) return;
    this.loading = true;
    this.statusText = 'Calculando el desvío por carretera para ' + place.name + '…';
    try {
      if (this.travelMode !== 'driving-car') {
        throw new Error('El cálculo de desvíos por carretera está disponible en el perfil Auto. Para bicicleta o caminata, calculá una variante outdoor con BRouter.');
      }
      this.selectedDetour = await this.planning.calculateDetour(
        this.origin, this.destination, {latitude: place.latitude, longitude: place.longitude}, this.travelMode,
      );
      this.detourPlace = place;
      this.savedRouteId = '';
      this.offlineReadiness = undefined;
      this.refreshMap();
    } catch (error) {
      this.error = error instanceof Error ? error.message : String(error);
    } finally {
      this.loading = false;
    }
  }

  async savePlace(place: RastroxTripPlace): Promise<void> {
    const all = await this.destinations.getAll();
    const sourceUrl = 'https://www.openstreetmap.org/' + place.osmType + '/' + place.osmId;
    const existing = all.find(item => item.sourceUrl === sourceUrl ||
      (item.name === place.name && Math.abs(item.latitude - place.latitude) < 0.00015 &&
       Math.abs(item.longitude - place.longitude) < 0.00015));
    const now = Date.now();
    const destination: SavedDestination = {
      ...(existing ?? {}),
      id: existing?.id ?? ('osm-' + place.osmType + '-' + place.osmId),
      name: place.name.slice(0, 120),
      description: [place.description, place.website ? 'Web: ' + place.website : undefined,
        'Importado desde OpenStreetMap por el planificador RastroX.'].filter(Boolean).join(' · ').slice(0, 10000),
      latitude: place.latitude,
      longitude: place.longitude,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      source: 'import',
      category: this.mapCategory(place),
      geography: {
        countryName: place.tags['addr:country'],
        provinceName: place.tags['addr:state'],
        localityName: place.locality ?? place.tags['addr:city'] ?? place.tags['addr:town'] ?? place.tags['addr:village'],
      },
      activities: this.mapActivities(place),
      sourceUrl,
      access: existing?.access ?? 'unknown',
      verification: existing?.verification ?? 'community',
      personalRating: existing?.personalRating,
      personalReview: existing?.personalReview,
    };
    await firstValueFrom(this.destinations.save(destination));
    this.statusText = 'Lugar guardado en Mis destinos: ' + place.name;
  }

  get detourDistanceDifferenceKm(): number {
    return this.selectedDetour && this.selectedRoute
      ? (this.selectedDetour.distanceMeters - this.selectedRoute.distanceMeters) / 1000 : 0;
  }

  get detourDurationDifferenceMinutes(): number {
    return this.selectedDetour && this.selectedRoute
      ? (this.selectedDetour.durationSeconds - this.selectedRoute.durationSeconds) / 60 : 0;
  }

  googleMapsUrl(place: RastroxTripPlace): string {
    const query = [place.name, place.locality].filter(Boolean).join(', ');
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);
  }

  async inspectOfflineReadiness(): Promise<void> {
    const route = this.selectedDetour ?? this.selectedRoute;
    if (!route || route.geometry.coordinates.length < 2) {
      this.error = 'Elegí primero una ruta con geometría GPS para comprobar su preparación offline.';
      return;
    }

    this.offlineCheckLoading = true;
    this.offlineReadiness = undefined;
    this.error = '';
    this.statusText = 'Comprobando solamente los datos locales de esta ruta…';
    try {
      const layerName = this.map?.getState().tilesName ?? 'osm';
      const routeCoordinates: RastroxRouteCoordinate[] = route.geometry.coordinates.map(point => [
        Number(point[0]),
        Number(point[1]),
      ] as RastroxRouteCoordinate);
      this.offlineReadiness = await this.offlineReadinessService.inspectRoute(
        routeCoordinates,
        layerName,
        this.savedRouteId === route.id,
      );
      this.statusText = this.offlineReadiness.readyToNavigateOffline
        ? 'La ruta, el mapa y la voz están preparados para una prueba sin conexión.'
        : 'La comprobación encontró elementos que todavía debés preparar.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : String(error);
      this.statusText = '';
    } finally {
      this.offlineCheckLoading = false;
    }
  }

  async navigateSelectedRoute(): Promise<void> {
    const route = this.selectedDetour ?? this.selectedRoute;
    if (this.travelMode === 'kayak') {
      this.error = 'Kayak no utiliza una ruta vial planificada. Iniciá GPS / Actividad en modo Kayak o abrí un track fluvial.';
      return;
    }
    if (this.plannedTravelMode && this.travelMode !== this.plannedTravelMode) {
      this.error = 'Cambiaste el perfil de transporte después de calcular la ruta. Volvé a buscar rutas con el nuevo perfil antes de iniciar la navegación.';
      return;
    }
    if (!route || route.geometry.coordinates.length < 2) {
      this.error = 'Elegí primero una ruta con geometría GPS.';
      return;
    }
    this.error = '';
    this.statusText = 'Iniciando navegación GPS y voz en español latinoamericano…';
    try {
      await this.navigation.startRoute(
        route.label,
        [route.geometry.coordinates.map(([longitude, latitude]) => ({
          lat: Number(latitude),
          lng: Number(longitude),
        }))],
        route.turnHints ?? [],
        {activityType: this.activityTypeForTravelMode()},
      );
      this.statusText = 'Navegación en vivo iniciada. ' +
        (route.turnHints?.length ? route.turnHints.length + ' indicaciones de giro del motor de rutas cargadas. ' : 'El navegador también detecta cambios de dirección sobre la geometría. ') +
        'Seguirá funcionando con la pantalla apagada y sin conexión.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : String(error);
      this.statusText = '';
    }
  }

  private activityTypeForTravelMode(): 'walking' | 'cycling' | 'driving' {
    return this.travelMode === 'foot-walking' ? 'walking'
      : this.travelMode === 'cycling-regular' ? 'cycling' : 'driving';
  }

  private async calculateOutdoorRoutes(
    origin: RastroxGeoPoint,
    destination: RastroxGeoPoint,
    profile: 'cycling-regular' | 'foot-walking',
    alternatives = 1,
  ): Promise<RastroxTripRoute[]> {
    const status = await this.brouter.getStatus().catch(() => undefined);
    const brouterProfile: RastroxBRouterProfile = profile === 'cycling-regular' ? 'fastbike' : 'trekking';
    const region = status && status.profiles.includes(brouterProfile)
      ? status.regions.find(candidate =>
          origin.longitude >= candidate.west && origin.longitude <= candidate.east &&
          origin.latitude >= candidate.south && origin.latitude <= candidate.north &&
          destination.longitude >= candidate.west && destination.longitude <= candidate.east &&
          destination.latitude >= candidate.south && destination.latitude <= candidate.north,
        )
      : undefined;
    if (region) {
      const result = await this.brouter.calculateRoute({
        startLat: origin.latitude, startLon: origin.longitude,
        endLat: destination.latitude, endLon: destination.longitude,
        regionId: region.id, profile: brouterProfile, timeoutSeconds: 60,
      });
      const parsed = JSON.parse(result.geojson) as {
        features?: Array<{geometry?: {type?: string; coordinates?: number[][]}}>
      };
      const geometry = parsed.features?.find(feature =>
        feature.geometry?.type === 'LineString' && (feature.geometry.coordinates?.length ?? 0) >= 2,
      )?.geometry?.coordinates;
      if (!geometry) throw new Error('BRouter no devolvió una geometría outdoor válida.');
      return [{
        id: 'brouter-' + brouterProfile + '-' + Date.now(),
        label: profile === 'cycling-regular' ? 'Ruta para bicicleta · BRouter' : 'Ruta a pie · BRouter',
        distanceMeters: result.distanceMeters,
        durationSeconds: this.parseBRouterDuration(result.formattedTime),
        geometry: {type: 'LineString', coordinates: geometry},
        turnHints: result.turnHints,
        summary: 'Calculada offline con perfil ' + brouterProfile + ' y datos regionales OSM',
        source: 'BRouter offline · ' + result.regionName + ' · datos OSM ' + result.dataDate,
      }];
    }
    const credentials = await this.planning.credentialStatus();
    if (!credentials.openRouteServiceConfigured) {
      throw new Error('No hay una región BRouter instalada que cubra origen y destino. Para ruteo outdoor online configurá una clave de OpenRouteService.');
    }
    return this.planning.calculateRoutes(origin, destination, profile, alternatives);
  }

  private parseBRouterDuration(value: string): number {
    const parts = value.split(':').map(part => Number(part));
    if (parts.length === 3 && parts.every(Number.isFinite)) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2 && parts.every(Number.isFinite)) return parts[0] * 3600 + parts[1] * 60;
    return 0;
  }

  async saveSelectedRoute(): Promise<void> {
    const route = this.selectedDetour ?? this.selectedRoute;
    if (this.plannedTravelMode && this.travelMode !== this.plannedTravelMode) {
      this.error = 'Cambiaste el perfil después de calcular la ruta. Volvé a buscarla antes de guardarla para conservar su tipo de actividad.';
      return;
    }
    if (!route) return;
    const collection = await firstValueFrom(this.collections.getMyTrails$());
    if (!collection) throw new Error('No se encontró la colección local Mis recorridos.');
    const name = this.selectedDetour && this.detourPlace
      ? 'Desvío por ' + this.detourPlace.name
      : 'Viaje · ' + this.originText.trim() + ' → ' + this.destinationText.trim();
    const points = route.geometry.coordinates.map(([lon, lat]) => '<trkpt lat="' + lat.toFixed(7) + '" lon="' + lon.toFixed(7) + '"></trkpt>').join('');
    const gpxActivity = this.travelMode === 'driving-car' ? 'driving' : this.travelMode === 'cycling-regular' ? 'biking' : 'hiking';
    const gpx = '<?xml version="1.0" encoding="UTF-8"?>' +
      '<gpx version="1.1" creator="RastroX" xmlns="http://www.topografix.com/GPX/1/1">' +
      '<metadata><name>' + this.xml(name) + '</name><desc>' +
      this.xml('Distancia: ' + (route.distanceMeters / 1000).toFixed(1) + ' km · ' + route.source) +
      '</desc><link href="https://www.openstreetmap.org/copyright"/></metadata>' +
      '<trk><name>' + this.xml(name) + '</name><type>' + gpxActivity + '</type><trkseg>' + points +
      '</trkseg></trk></gpx>';
    // Trailence's importer consumes ArrayBuffer, not a JavaScript string.
    const encodedGpx = new TextEncoder().encode(gpx);
    const gpxBuffer = new ArrayBuffer(encodedGpx.byteLength);
    new Uint8Array(gpxBuffer).set(encodedGpx);
    const imports = importGpx(
      // The import flow registers the resulting GPX in the user's local collection.
      this.injector,
      gpxBuffer,
      collection.getContentOwner(),
      collection.uuid,
      undefined,
      TrailSourceType.FILE_IMPORT,
      'RastroX planificador · ' + route.source,
      Date.now(),
    );
    await Promise.all(imports.map(value => value.allDone));
    this.savedRouteId = route.id;
    this.offlineReadiness = undefined;
    this.statusText = 'Ruta guardada en Mis recorridos.';
  }

  refreshMap(): void {
    const elements: MapElement[] = [];
    const selected = this.selectedRoute;
    for (const [index, route] of this.routes.entries()) {
      elements.push(new TripRouteMapElement(route, ['#1565c0', '#d97706', '#0f766e'][index % 3], route.id === selected?.id));
    }
    if (this.selectedDetour) elements.push(new TripRouteMapElement(this.selectedDetour, '#a21caf', true));
    for (const place of this.filteredPlaces) elements.push(new TripPlaceMapElement(place));
    this.mapElementsSubject.next(elements);
  }

  categories(): string[] {
    return [...new Set(this.places.map(place => place.category))].sort();
  }

  formatDistance(meters: number): string { return (meters / 1000).toFixed(1) + ' km'; }
  formatDuration(seconds: number): string {
    if (!seconds) return 'N/D';
    return Math.floor(seconds / 3600) + ' h ' + Math.round((seconds % 3600) / 60) + ' min';
  }

  private mapCategory(place: RastroxTripPlace): SavedDestination['category'] {
    const t = place.tags;
    if (t['natural'] === 'waterfall') return 'waterfall';
    if (t['natural'] === 'beach' || t['leisure'] === 'beach_resort') return 'beach';
    if (t['tourism'] === 'camp_site') return 'camping';
    if (t['tourism'] === 'museum') return 'museum';
    if (t['historic']) return 'heritage';
    if (t['leisure'] === 'nature_reserve' || t['boundary'] === 'protected_area') return 'nature-reserve';
    if (t['tourism'] === 'viewpoint') return 'viewpoint';
    return t['amenity'] === 'restaurant' ? 'general' : 'recreation';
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

  private xml(value: string): string {
    return value.replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'}[char] ?? char));
  }

}
