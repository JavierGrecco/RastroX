import { ChangeDetectionStrategy, Component, Injector, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import * as L from 'leaflet';
import { AlertController, IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput, IonItem, IonLabel, IonList, IonModal, IonTextarea, IonTitle, IonToolbar, IonSelect, IonSelectOption, IonSegment, IonSegmentButton } from '@ionic/angular';
import { AsyncPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HeaderComponent } from '@trailence/components/header/header.component';
import { MapComponent } from '@trailence/components/map/map.component';
import { MapElement } from '@trailence/components/map/map-element';
import { GeolocationService } from '@trailence/services/geolocation/geolocation.service';
import { I18nService } from '@trailence/services/i18n/i18n.service';
import { FileService } from '@trailence/services/file/file.service';
import { DestinationAccess, FishingSpotVisit, SavedDestination, SavedDestinationCategory, SavedDestinationsService } from '@trailence/services/rastrox/saved-destinations.service';
import { CatalogPlace, MISIONES_PLACE_CATALOG, isCatalogPlaceMappable, withSavedCatalogCoordinates } from '@trailence/services/rastrox/rastrox-place-catalog';
import { RastroxTripPlanningService } from '@trailence/services/rastrox/rastrox-trip-planning.service';
import type { RastroxPlaceGeocodingCandidate } from '@trailence/services/rastrox/rastrox-trip-planning.service';
import {
  isValidCoordinates,
  parseDestinationsGeoJson,
  parseSharedLocation,
  serializeDestinationsGeoJson,
} from '@trailence/services/rastrox/saved-destinations.utils';
import { BinaryContent } from '@trailence/utils/binary-content';
import { OpenFileRequest } from '@trailence/services/file/file.interface';
import { BehaviorSubject, Observable, combineLatest, firstValueFrom, map } from 'rxjs';
import Trailence from '@trailence/services/trailence.service';
import { Capacitor } from '@capacitor/core';
import { parseGpxDestinationWaypoints, parseKmlDestinationPoints } from '@trailence/services/rastrox/rastrox-external-place-import';
import { RastroxBRouterProfile, RastroxBRouterService } from '@trailence/services/rastrox/rastrox-brouter.service';
import { RastroxNavigationService } from '@trailence/services/rastrox/rastrox-navigation.service';

class CatalogPlaceMapElement implements MapElement {
  public readonly bounds: L.LatLngBounds;
  public highlighted = false;
  private readonly marker: L.Marker;

  constructor(place: CatalogPlace) {
    const position: L.LatLngTuple = [place.latitude!, place.longitude!];
    this.marker = L.marker(position, {title: '★ ' + place.name}).bindTooltip(place.name);
    this.bounds = L.latLngBounds(position, position);
  }

  addTo(map: L.Map): void { this.marker.addTo(map); }
  remove(): void { this.marker.remove(); }
  bringToFront(): void { this.marker.setZIndexOffset(this.highlighted ? 1000 : 0); }
}

class SavedDestinationMapElement implements MapElement {
  public readonly bounds: L.LatLngBounds;
  public highlighted = false;
  private readonly marker: L.Marker;

  constructor(destination: SavedDestination) {
    const position: L.LatLngTuple = [destination.latitude, destination.longitude];
    const markerTitle = destination.category === 'fishing' ? '🎣 ' + destination.name : destination.name;
    this.marker = L.marker(position, {title: markerTitle}).bindTooltip(markerTitle);
    this.bounds = L.latLngBounds(position, position);
  }

  addTo(map: L.Map): void {
    this.marker.addTo(map);
  }

  remove(): void {
    this.marker.remove();
  }

  bringToFront(): void {
    this.marker.setZIndexOffset(this.highlighted ? 1000 : 0);
  }
}

@Component({
  selector: 'app-rastrox-destinations',
  templateUrl: './rastrox-destinations.page.html',
  styleUrls: ['./rastrox-destinations.page.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
    FormsModule,
    HeaderComponent,
    MapComponent,
    IonContent, IonButton, IonButtons, IonIcon, IonInput, IonItem, IonLabel,
    IonList, IonModal, IonTextarea, IonHeader, IonToolbar, IonTitle, IonFooter, IonSelect, IonSelectOption, IonSegment, IonSegmentButton,
  ],
})
export class RastroxDestinationsPage {
  @ViewChild(MapComponent) private map?: MapComponent;

  public readonly destinations$: Observable<SavedDestination[]>;
  public readonly mapElements$: Observable<MapElement[]>;
  public readonly catalogPlaces = MISIONES_PLACE_CATALOG;
  public destinationView: 'explore' | 'saved' = 'explore';
  private readonly destinationViewSubject = new BehaviorSubject<'explore' | 'saved'>('explore');

  public savedSearch = '';
  public savedCountryFilter = '';
  public savedProvinceFilter = '';
  public savedLocalityFilter = '';
  public savedActivityFilter = '';
  public savedCategoryFilter = '';
  public savedMinimumRating = '';
  public catalogSearch = '';
  public catalogLocalityFilter = '';
  public catalogKindFilter = '';
  public catalogActivityFilter = '';
  public catalogLocationBusyId = '';

  public sharedLocation = '';
  public editorOpen = false;
  public saving = false;
  public formError = '';

  public editing?: SavedDestination;
  public name = '';
  public description = '';
  public category: SavedDestinationCategory = 'general';
  public geographyCountryCode = 'AR';
  public geographyCountryName = 'Argentina';
  public geographyProvinceCode = 'AR-N';
  public geographyProvinceName = 'Misiones';
  public geographyDepartment = '';
  public geographyLocality = '';
  public geographyRegion = '';
  public activities: string[] = [];
  public sourceUrl = '';
  public access: DestinationAccess = 'unknown';
  public verification: SavedDestination['verification'] = 'user';
  public personalRating = '';
  public personalReview = '';
  public catalogPlaceId = '';
  public fishingSpecies = '';
  public fishingBait = '';
  public fishingConditions = '';

  public visitEditorOpen = false;
  public visitSaving = false;
  public visitDestination?: SavedDestination;
  public visitDate = '';
  public visitSpecies = '';
  public visitBait = '';
  public visitWaterLevel = '';
  public visitConditions = '';
  public visitCatchCount = '';
  public visitLargestCatchCm = '';
  public visitNotes = '';

  public readonly destinationCategories: SavedDestinationCategory[] = [
    'general', 'waterfall', 'fishing', 'boat-access', 'trailhead', 'viewpoint', 'camp', 'water-source',
    'nature-reserve', 'heritage', 'museum', 'thematic-park', 'camping', 'beach', 'birding-site',
    'mate-point', 'tea-experience', 'geological-site', 'recreation',
  ];
  public readonly activityOptions = [
    'walking', 'hiking', 'running', 'trail', 'moutain-biking', 'gravel-biking', 'road-biking',
    'horseback-riding', 'skiing', 'snowshoeing', 'canoe', 'kayak', 'on-water', 'fishing',
    'motorcycling', 'driving', 'four-wheel-drive', 'birdwatching', 'photography', 'camping',
    'nature', 'heritage', 'history', 'museum', 'agrotourism', 'geology', 'swimming', 'picnic',
  ];
  public latitude = '';
  public longitude = '';
  private source: SavedDestination['source'] = 'manual';

  constructor(
    public readonly i18n: I18nService,
    private readonly destinations: SavedDestinationsService,
    private readonly geolocation: GeolocationService,
    private readonly alerts: AlertController,
    private readonly files: FileService,
    private readonly route: ActivatedRoute,
    private readonly brouter: RastroxBRouterService,
    private readonly navigation: RastroxNavigationService,
    private readonly tripPlanning: RastroxTripPlanningService,
  ) {
    this.setDestinationView(this.route.snapshot.queryParamMap.get('view') ?? 'explore');
    this.destinations$ = destinations.destinations$;
    this.mapElements$ = combineLatest([this.destinations$, this.destinationViewSubject]).pipe(
      map(([items, view]) => view === 'saved'
        ? items.map(item => new SavedDestinationMapElement(item))
        : this.catalogPlacesWithSavedCoordinates(items)
          .filter(isCatalogPlaceMappable)
          .map(item => new CatalogPlaceMapElement(item)),
      ),
    );
  }

  setDestinationView(value: string | number | undefined): void {
    this.destinationView = value === 'saved' ? 'saved' : 'explore';
    this.destinationViewSubject.next(this.destinationView);
    this.formError = '';
  }

  mapClick(position: L.LatLngLiteral): void {
    if (this.destinationView !== 'saved') return;
    this.openEditor(undefined, position.lat, position.lng, 'map');
  }

  newDestination(): void {
    this.openEditor(undefined, undefined, undefined, 'manual');
  }

  editDestination(destination: SavedDestination): void {
    this.openEditor(destination, destination.latitude, destination.longitude, destination.source);
  }

  private openEditor(
    destination: SavedDestination | undefined,
    latitude: number | undefined,
    longitude: number | undefined,
    source: SavedDestination['source'],
  ): void {
    this.editing = destination;
    this.name = destination?.name ?? '';
    this.description = destination?.description ?? '';
    this.category = destination?.category ?? 'general';
    this.geographyCountryCode = destination?.geography?.countryCode ?? 'AR';
    this.geographyCountryName = destination?.geography?.countryName ?? 'Argentina';
    this.geographyProvinceCode = destination?.geography?.provinceCode ?? '';
    this.geographyProvinceName = destination?.geography?.provinceName ?? '';
    this.geographyDepartment = destination?.geography?.departmentName ?? '';
    this.geographyLocality = destination?.geography?.localityName ?? '';
    this.geographyRegion = destination?.geography?.regionName ?? '';
    this.activities = [...(destination?.activities ?? [])];
    this.sourceUrl = destination?.sourceUrl ?? '';
    this.access = destination?.access ?? 'unknown';
    this.verification = destination?.verification ?? 'user';
    this.personalRating = destination?.personalRating ? String(destination.personalRating) : '';
    this.personalReview = destination?.personalReview ?? '';
    this.catalogPlaceId = destination?.catalogPlaceId ?? '';
    this.fishingSpecies = destination?.fishingDetails?.species ?? '';
    this.fishingBait = destination?.fishingDetails?.bait ?? '';
    this.fishingConditions = destination?.fishingDetails?.conditions ?? '';
    this.latitude = latitude === undefined ? '' : String(latitude);
    this.longitude = longitude === undefined ? '' : String(longitude);
    this.source = source;
    this.formError = '';
    this.editorOpen = true;
  }

  closeEditor(): void {
    this.editorOpen = false;
    this.formError = '';
  }

  private catalogPlacesWithSavedCoordinates(saved: SavedDestination[]): CatalogPlace[] {
    return MISIONES_PLACE_CATALOG.map(place =>
      withSavedCatalogCoordinates(place, saved.find(item => item.catalogPlaceId === place.id)),
    );
  }

  saveDestination(): void {
    const cleanName = this.name.trim();
    const latitude = Number(this.latitude);
    const longitude = Number(this.longitude);
    if (!cleanName) {
      this.formError = this.i18n.texts.pages.rastrox_destinations.name_required;
      return;
    }
    if (!this.latitude.trim() || !this.longitude.trim() || !isValidCoordinates(latitude, longitude)) {
      this.formError = this.i18n.texts.pages.rastrox_destinations.coordinates_invalid;
      return;
    }

    const now = Date.now();
    const destination: SavedDestination = {
      id: this.editing?.id ?? this.newId(),
      name: cleanName,
      description: this.description.trim(),
      latitude,
      longitude,
      coordinateAccuracy: this.editing && (this.editing.latitude !== latitude || this.editing.longitude !== longitude)
        ? 'site' : this.editing?.coordinateAccuracy,
      coordinateSource: this.editing && (this.editing.latitude !== latitude || this.editing.longitude !== longitude)
        ? 'Coordenada ajustada manualmente por el usuario' : this.editing?.coordinateSource,
      createdAt: this.editing?.createdAt ?? now,
      updatedAt: now,
      source: this.source,
      category: this.category,
      geography: {
        countryCode: this.geographyCountryCode.trim().toUpperCase() || undefined,
        countryName: this.geographyCountryName.trim() || undefined,
        provinceCode: this.geographyProvinceCode.trim().toUpperCase() || undefined,
        provinceName: this.geographyProvinceName.trim() || undefined,
        departmentName: this.geographyDepartment.trim() || undefined,
        localityName: this.geographyLocality.trim() || undefined,
        regionName: this.geographyRegion.trim() || undefined,
      },
      activities: [...new Set(this.activities)].slice(0, 30),
      sourceUrl: this.sourceUrl.trim().slice(0, 2000) || undefined,
      access: this.access,
      verification: this.verification,
      personalRating: this.personalRating.trim() ? Number(this.personalRating) : undefined,
      personalReview: this.personalReview.trim().slice(0, 4000) || undefined,
      catalogPlaceId: this.catalogPlaceId || undefined,
      fishingDetails: this.category === 'fishing' ? {
        species: this.fishingSpecies.trim() || undefined,
        bait: this.fishingBait.trim() || undefined,
        conditions: this.fishingConditions.trim() || undefined,
      } : undefined,
    };

    this.saving = true;
    this.destinations.save(destination).subscribe({
      next: () => {
        this.saving = false;
        this.closeEditor();
      },
      error: () => {
        this.saving = false;
        this.formError = this.i18n.texts.pages.rastrox_destinations.save_error;
      },
    });
  }

  openCatalogEditor(place: CatalogPlace, latitude?: number, longitude?: number, existing?: SavedDestination): void {
    this.openEditor(existing, latitude, longitude, existing?.source ?? 'catalog');
    this.catalogPlaceId = place.id;
    this.name = place.name;
    this.description = place.summary;
    this.category = this.catalogKindToDestinationCategory(place.kind);
    this.geographyCountryCode = place.geography.countryCode;
    this.geographyCountryName = place.geography.countryName;
    this.geographyProvinceCode = place.geography.provinceCode ?? '';
    this.geographyProvinceName = place.geography.provinceName ?? '';
    this.geographyDepartment = place.geography.departmentName ?? '';
    this.geographyLocality = place.geography.localityName ?? '';
    this.geographyRegion = place.geography.tourismRegion ?? '';
    this.activities = [...place.activities];
    this.sourceUrl = place.sources[0]?.url ?? '';
    this.access = place.access;
    this.verification = place.verification === 'official-tourism' || place.verification === 'official-conservation'
      ? 'official' : place.verification === 'needs-location-review' ? 'needs-review' : 'community';
  }

  async addCatalogPlace(place: CatalogPlace): Promise<void> {
    const existing = (await this.destinations.getAll()).find(item => item.catalogPlaceId === place.id);
    const latitude = existing?.latitude ?? place.latitude;
    const longitude = existing?.longitude ?? place.longitude;
    this.openCatalogEditor(place, latitude, longitude, existing);
    if (latitude === undefined || longitude === undefined) {
      this.formError = 'Esta ficha aún no tiene coordenadas. Podés ubicarlas ahora en el mapa o cargar latitud y longitud; al guardar, la corrección queda vinculada a esta ficha y aparece en adelante en el mapa y las búsquedas.';
    } else if (existing) {
      this.formError = 'Ya tenés esta ficha en Mis destinos. Estás editando el mismo registro: cualquier cambio de ubicación se actualizará sin crear duplicados.';
    }
  }

  filterDestinations(items: SavedDestination[]): SavedDestination[] {
    const text = this.savedSearch.trim().toLocaleLowerCase('es');
    return items.filter(item => {
      if (text && ![item.name, item.description, item.geography?.localityName, item.geography?.provinceName]
        .some(value => value?.toLocaleLowerCase('es').includes(text))) return false;
      if (this.savedCountryFilter && item.geography?.countryName !== this.savedCountryFilter) return false;
      if (this.savedProvinceFilter && item.geography?.provinceName !== this.savedProvinceFilter) return false;
      if (this.savedLocalityFilter && item.geography?.localityName !== this.savedLocalityFilter) return false;
      if (this.savedActivityFilter && !(item.activities ?? []).includes(this.savedActivityFilter)) return false;
      if (this.savedCategoryFilter && (item.category ?? 'general') !== this.savedCategoryFilter) return false;
      if (this.savedMinimumRating && (item.personalRating ?? 0) < Number(this.savedMinimumRating)) return false;
      return true;
    });
  }

  filteredCatalogPlaces(saved: SavedDestination[] = []): CatalogPlace[] {
    const term = this.catalogSearch.trim().toLocaleLowerCase('es');
    return this.catalogPlacesWithSavedCoordinates(saved).filter(place => {
      if (term && ![place.name, place.summary, place.geography.localityName, place.geography.tourismRegion, ...(place.aliases ?? [])]
        .some(value => value?.toLocaleLowerCase('es').includes(term))) return false;
      if (this.catalogLocalityFilter && place.geography.localityName !== this.catalogLocalityFilter) return false;
      if (this.catalogKindFilter && place.kind !== this.catalogKindFilter) return false;
      if (this.catalogActivityFilter && !place.activities.includes(this.catalogActivityFilter)) return false;
      return true;
    });
  }

  savedFilterOptions(items: SavedDestination[], field: 'country' | 'province' | 'locality'): string[] {
    const values = items.map(item => field === 'country' ? item.geography?.countryName
      : field === 'province' ? item.geography?.provinceName : item.geography?.localityName);
    return [...new Set(values.filter((value): value is string => !!value))].sort((a, b) => a.localeCompare(b, 'es'));
  }

  catalogLocalities(): string[] {
    return [...new Set(MISIONES_PLACE_CATALOG.map(place => place.geography.localityName).filter((value): value is string => !!value))]
      .sort((a, b) => a.localeCompare(b, 'es'));
  }

  catalogKinds(): string[] {
    return [...new Set(MISIONES_PLACE_CATALOG.map(place => place.kind))].sort();
  }

  categoryLabel(category: string | undefined): string {
    const labels: Record<string, string> = {
      general: 'Lugar general', waterfall: 'Salto o cascada', fishing: 'Pesca', 'boat-access': 'Acceso náutico',
      trailhead: 'Inicio de sendero', viewpoint: 'Mirador', camp: 'Campamento', 'water-source': 'Agua',
      'nature-reserve': 'Reserva natural', heritage: 'Patrimonio', museum: 'Museo', 'thematic-park': 'Parque temático',
      camping: 'Camping', beach: 'Playa o balneario', 'birding-site': 'Avistaje de aves', 'mate-point': 'Mate Point',
      'tea-experience': 'Experiencia de té', 'geological-site': 'Geología / cueva', recreation: 'Recreación',
    };
    return labels[category ?? 'general'] ?? category ?? 'Lugar general';
  }

  formatActivities(activities: string[] | undefined): string {
    return (activities ?? []).map(activity => this.activityLabel(activity)).join(' · ');
  }

  activityLabel(activity: string): string {
    const labels: Record<string, string> = {
      walking: 'Caminata', hiking: 'Senderismo', running: 'Running', trail: 'Trail running',
      'moutain-biking': 'MTB', 'gravel-biking': 'Gravel', 'road-biking': 'Ciclismo de ruta',
      'horseback-riding': 'Cabalgata', canoe: 'Canoa', kayak: 'Kayak', 'on-water': 'Náutica',
      fishing: 'Pesca', motorcycling: 'Motociclismo', driving: 'Conducción', 'four-wheel-drive': '4x4',
      birdwatching: 'Avistaje de aves', photography: 'Fotografía', camping: 'Camping', nature: 'Naturaleza',
      heritage: 'Patrimonio', history: 'Historia', museum: 'Museos', agrotourism: 'Agroturismo',
      geology: 'Geología', swimming: 'Natación', picnic: 'Picnic',
    };
    return labels[activity] ?? activity;
  }

  placeKindLabel(kind: string): string {
    const labels: Record<string, string> = {
      waterfall: 'Salto o cascada', 'national-park': 'Parque nacional', 'provincial-park': 'Parque provincial',
      'municipal-park': 'Parque municipal', 'nature-reserve': 'Reserva natural', 'biosphere-reserve': 'Reserva de biosfera',
      'protected-landscape': 'Paisaje protegido', 'private-reserve': 'Reserva privada', heritage: 'Patrimonio',
      museum: 'Museo', monument: 'Monumento', 'geological-site': 'Geología / cueva', viewpoint: 'Mirador',
      'thematic-park': 'Parque temático', camping: 'Camping', beach: 'Balneario / playa',
      'mate-experience': 'Mate Point', 'tea-experience': 'Experiencia de té',
      'birding-site': 'Avistaje de aves', recreation: 'Recreación', cave: 'Gruta / cueva', town: 'Localidad',
    };
    return labels[kind] ?? kind;
  }

  accessLabel(access: string): string {
    const labels: Record<string, string> = {
      'public-confirmed': 'Acceso público (confirmar operación)',
      'check-before-visit': 'Consultar antes de visitar',
      'private-permission': 'Propiedad privada / requiere permiso',
      'seasonal-or-weather-dependent': 'Depende del clima o nivel del río',
      unknown: 'Acceso no confirmado',
    };
    return labels[access] ?? access;
  }

  private catalogKindToDestinationCategory(kind: string): SavedDestinationCategory {
    const mapping: Record<string, SavedDestinationCategory> = {
      waterfall: 'waterfall', 'national-park': 'nature-reserve', 'provincial-park': 'nature-reserve',
      'municipal-park': 'nature-reserve', 'nature-reserve': 'nature-reserve',
      'biosphere-reserve': 'nature-reserve', 'protected-landscape': 'viewpoint',
      'private-reserve': 'nature-reserve', heritage: 'heritage', museum: 'museum',
      monument: 'heritage', 'geological-site': 'geological-site', viewpoint: 'viewpoint',
      'thematic-park': 'thematic-park', camping: 'camping', beach: 'beach',
      'mate-experience': 'mate-point', 'tea-experience': 'tea-experience',
      'birding-site': 'birding-site', recreation: 'recreation', cave: 'geological-site',
    };
    return mapping[kind] ?? 'general';
  }

  async locateCatalogPlace(place: CatalogPlace): Promise<void> {
    if (this.catalogLocationBusyId) return;
    const consent = await this.alerts.create({
      header: 'Buscar ubicación del atractivo',
      message: 'Se enviarán el nombre del lugar y su localidad a Photon / OpenStreetMap para encontrar coordenadas. La posición resultante se mostrará como aproximada y podrás revisarla antes de navegar.',
      buttons: [{text: 'Cancelar', role: 'cancel'}, {text: 'Buscar ubicación', role: 'confirm'}],
    });
    await consent.present();
    if ((await consent.onDidDismiss()).role !== 'confirm') return;
    this.catalogLocationBusyId = place.id;
    this.navigationStatusText = 'Buscando coordenadas para ' + place.name + '…';
    try {
      const query = [place.name, place.geography.localityName, place.geography.provinceName, place.geography.countryName]
        .filter(Boolean).join(', ');
      const found = await this.tripPlanning.searchPlaceLocations(query, 5);
      const candidates = found.filter(candidate =>
        (!candidate.country || /argentina/i.test(candidate.country)) &&
        (!candidate.state || !place.geography.provinceName ||
          candidate.state.toLocaleLowerCase('es').includes(place.geography.provinceName.toLocaleLowerCase('es')) ||
          place.geography.provinceName.toLocaleLowerCase('es').includes(candidate.state.toLocaleLowerCase('es'))),
      ).slice(0, 5);
      if (candidates.length === 0) {
        throw new Error('No se encontró un resultado geográfico en la provincia esperada. No asigné una coordenada por aproximación de localidad.');
      }
      const picker = await this.alerts.create({
        header: 'Confirmar ubicación · ' + place.name,
        message: 'Elegí el resultado que corresponde al atractivo. No selecciones solo la localidad o el centro urbano si no representa el lugar que buscás.',
        buttons: [
          {text: 'Cancelar', role: 'cancel'},
          ...candidates.map((candidate, index) => ({
            text: ((candidate.label || 'Resultado ' + (index + 1)) + ' · ' + (candidate.osmValue ?? candidate.osmType ?? 'OSM') + ' (' + candidate.latitude.toFixed(5) + ', ' + candidate.longitude.toFixed(5) + ')').slice(0, 150),
            handler: () => { void this.saveGeocodedCatalogPlace(place, candidate); },
          })),
        ],
      });
      await picker.present();
    } catch (error) {
      this.navigationStatusText = error instanceof Error ? error.message : String(error);
    } finally {
      this.catalogLocationBusyId = '';
    }
  }

  private async saveGeocodedCatalogPlace(place: CatalogPlace, candidate: RastroxPlaceGeocodingCandidate): Promise<void> {
    this.catalogLocationBusyId = place.id;
    this.navigationStatusText = 'Guardando la ubicación aproximada de ' + place.name + '…';
    try {
      const all = await this.destinations.getAll();
      const existing = all.find(item => item.catalogPlaceId === place.id);
      const now = Date.now();
      const destination: SavedDestination = {
        ...(existing ?? {}),
        id: existing?.id ?? 'catalog-' + place.id,
        name: place.name, description: place.summary,
        latitude: candidate.latitude, longitude: candidate.longitude,
        coordinateAccuracy: 'approximate',
        coordinateSource: ('Photon · OpenStreetMap ' + (candidate.osmType && candidate.osmId ? candidate.osmType + '/' + candidate.osmId + ' · ' : '· ') + candidate.label).slice(0, 300),
        createdAt: existing?.createdAt ?? now, updatedAt: now,
        source: existing?.source ?? 'catalog',
        category: this.catalogKindToDestinationCategory(place.kind),
        geography: {
          countryCode: place.geography.countryCode, countryName: place.geography.countryName,
          provinceCode: place.geography.provinceCode, provinceName: place.geography.provinceName,
          departmentName: place.geography.departmentName, localityName: place.geography.localityName,
          regionName: place.geography.tourismRegion,
        },
        activities: [...place.activities],
        sourceUrl: existing?.sourceUrl ?? place.sources[0]?.url,
        catalogPlaceId: place.id, access: existing?.access ?? place.access,
        verification: existing?.verification ?? 'needs-review',
        personalRating: existing?.personalRating, personalReview: existing?.personalReview,
        fishingDetails: existing?.fishingDetails, fishingVisits: existing?.fishingVisits,
      };
      await firstValueFrom(this.destinations.save(destination));
      this.navigationStatusText = 'Ubicación aproximada guardada para ' + place.name + '. Revisá el marcador en el mapa antes de salir.';
      this.map?.goTo(candidate.latitude, candidate.longitude, 16);
    } catch (error) {
      this.navigationStatusText = error instanceof Error ? error.message : String(error);
    } finally {
      this.catalogLocationBusyId = '';
    }
  }

  goToCatalogPlace(place: CatalogPlace): void {
    if (!isCatalogPlaceMappable(place)) {
      this.navigationStatusText = 'Este atractivo todavía no tiene coordenadas. Usá Buscar ubicación primero.';
      return;
    }
    this.map?.goTo(place.latitude!, place.longitude!, 16);
  }

  async useCurrentLocation(): Promise<void> {
    try {
      const position = await this.geolocation.getCurrentPosition();
      if (this.editorOpen) {
        // Keep the active destination/catalog ID; only update its coordinates.
        this.latitude = String(position.l);
        this.longitude = String(position.n);
        this.source = 'gps';
        this.formError = 'Ubicación GPS cargada. Al guardar se actualizará esta misma ficha y no se creará un duplicado.';
        return;
      }
      this.openEditor(undefined, position.l, position.n, 'gps');
    } catch {
      this.formError = this.i18n.texts.pages.rastrox_destinations.gps_error;
    }
  }

  readSharedLocation(): void {
    const coordinates = parseSharedLocation(this.sharedLocation);
    if (!coordinates) {
      this.formError = this.i18n.texts.pages.rastrox_destinations.parse_error;
      return;
    }
    this.openEditor(undefined, coordinates.latitude, coordinates.longitude, 'shared-link');
    this.sharedLocation = '';
  }

  async exportDestinations(): Promise<void> {
    this.formError = '';
    try {
      const all = await this.destinations.getAll();
      const geoJson = serializeDestinationsGeoJson(all);
      const data = new Blob([geoJson], {type: 'application/geo+json;charset=utf-8'});
      await this.files.saveBinaryData('rastrox-destinations.geojson', new BinaryContent(data));
      this.formError = this.i18n.texts.pages.rastrox_destinations.export_done.replace('{{1}}', String(all.length));
    } catch {
      this.formError = this.i18n.texts.pages.rastrox_destinations.export_error;
    }
  }

  importDestinations(): void {
    this.formError = '';
    const text = this.i18n.texts.pages.rastrox_destinations;
    this.files.openFileDialog(new OpenFileRequest<undefined, number>(
      text.import_geojson,
      [
        {mime: 'application/geo+json', extensions: ['geojson']},
        {mime: 'application/json', extensions: ['json']},
        {mime: 'application/gpx+xml', extensions: ['gpx']},
        {mime: 'application/vnd.google-earth.kml+xml', extensions: ['kml']},
      ],
      false,
      () => Promise.resolve(undefined),
      async (_index, _count, _state, filename, fileContent) => {
        const sourceText = new TextDecoder('utf-8', {fatal: true}).decode(fileContent);
        const extension = filename.toLowerCase().split('.').pop();
        const imported = extension === 'gpx'
          ? parseGpxDestinationWaypoints(sourceText)
          : extension === 'kml'
            ? parseKmlDestinationPoints(sourceText)
            : parseDestinationsGeoJson(sourceText);
        if (imported.length === 0) return 0;

        const existing = await this.destinations.getAll();
        const accepted: SavedDestination[] = [];
        for (const candidate of imported) {
          const normalizedName = candidate.name.trim().toLocaleLowerCase('es');
          const isDuplicate = [...existing, ...accepted].some(saved =>
            saved.name.trim().toLocaleLowerCase('es') === normalizedName &&
            Math.abs(saved.latitude - candidate.latitude) < 0.00015 &&
            Math.abs(saved.longitude - candidate.longitude) < 0.00015,
          );
          if (!isDuplicate) accepted.push(candidate);
        }
        if (accepted.length > 0) await firstValueFrom(this.destinations.saveMany(accepted));
        return accepted.length;
      },
      (_state, results, errors) => {
        if (errors.length > 0) {
          this.formError = text.import_error;
          return;
        }
        const count = results.reduce((total, current) => total + current, 0);
        this.formError = text.import_done.replace('{{1}}', String(count));
      },
    ));
  }

  recordFishingVisit(destination: SavedDestination): void {
    this.visitDestination = destination;
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    this.visitDate = now.toISOString().slice(0, 16);
    this.visitSpecies = destination.fishingDetails?.species ?? '';
    this.visitBait = destination.fishingDetails?.bait ?? '';
    this.visitWaterLevel = '';
    this.visitConditions = destination.fishingDetails?.conditions ?? '';
    this.visitCatchCount = '';
    this.visitLargestCatchCm = '';
    this.visitNotes = '';
    this.visitEditorOpen = true;
  }

  closeFishingVisitEditor(): void {
    this.visitEditorOpen = false;
    this.visitDestination = undefined;
  }

  saveFishingVisit(): void {
    const destination = this.visitDestination;
    const visitedAt = new Date(this.visitDate).getTime();
    const catchCount = this.visitCatchCount.trim() ? Number(this.visitCatchCount) : undefined;
    const largestCatchCm = this.visitLargestCatchCm.trim() ? Number(this.visitLargestCatchCm) : undefined;
    if (!destination || !Number.isFinite(visitedAt) || visitedAt <= 0 ||
        (catchCount !== undefined && (!Number.isInteger(catchCount) || catchCount < 0 || catchCount > 5000)) ||
        (largestCatchCm !== undefined && (!Number.isFinite(largestCatchCm) || largestCatchCm < 0 || largestCatchCm > 2000))) {
      this.formError = this.i18n.texts.pages.rastrox_destinations.visit_invalid;
      return;
    }

    const visit: FishingSpotVisit = {
      id: this.newId(),
      visitedAt,
      species: this.visitSpecies.trim() || undefined,
      bait: this.visitBait.trim() || undefined,
      waterLevel: this.visitWaterLevel.trim() || undefined,
      conditions: this.visitConditions.trim() || undefined,
      catchCount,
      largestCatchCm,
      notes: this.visitNotes.trim() || undefined,
    };
    this.visitSaving = true;
    this.destinations.save({
      ...destination,
      fishingVisits: [...(destination.fishingVisits ?? []), visit],
      updatedAt: Date.now(),
    }).subscribe({
      next: () => {
        this.visitSaving = false;
        this.closeFishingVisitEditor();
        this.formError = this.i18n.texts.pages.rastrox_destinations.visit_saved;
      },
      error: () => {
        this.visitSaving = false;
        this.formError = this.i18n.texts.pages.rastrox_destinations.save_error;
      },
    });
  }

  formatVisitDate(timestamp: number): string {
    return new Intl.DateTimeFormat(undefined, {dateStyle: 'medium', timeStyle: 'short'}).format(new Date(timestamp));
  }

  destinationCategoryLabel(category: SavedDestinationCategory | undefined): string {
    const key = 'category_' + (category ?? 'general');
    return this.i18n.texts.pages.rastrox_destinations[key] ?? this.i18n.texts.pages.rastrox_destinations.category_general;
  }

  openGoogleMaps(name: string, locality?: string, province?: string, country?: string): void {
    const query = [name, locality, province, country].filter(value => !!value?.trim()).join(', ');
    const url = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);
    if (Capacitor.isNativePlatform()) {
      void Trailence.openLink({link: url});
    } else {
      globalThis.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  public navigationStatusText = '';

  async navigateToDestination(destination: SavedDestination): Promise<void> {
    await this.navigateToCoordinates(
      destination.name,
      destination.latitude,
      destination.longitude,
      destination.activities ?? [],
    );
  }

  async navigateToCoordinates(
    name: string,
    latitude: number,
    longitude: number,
    activities: string[] = [],
  ): Promise<void> {
    const alert = await this.alerts.create({
      header: 'Cómo querés llegar a ' + name + '?',
      message: 'Conducción por calles: se enviarán tu posición GPS y el destino al motor online de rutas (OpenRouteService si está configurado, o OSRM). Trekking / bicicleta: usa exclusivamente los segmentos y perfiles BRouter instalados en el teléfono, sin enviar tu posición a un servicio de ruteo externo.',
      buttons: [
        {text: 'Cancelar', role: 'cancel'},
        {text: 'Conducir por calles · online', handler: () => { void this.navigateOnlineToCoordinates(name, latitude, longitude); }},
        {text: 'Trekking / bicicleta · BRouter offline', handler: () => { void this.navigateOfflineToCoordinates(name, latitude, longitude, activities); }},
      ],
    });
    await alert.present();
  }

  private async navigateOnlineToCoordinates(name: string, latitude: number, longitude: number): Promise<void> {
    this.navigationStatusText = 'Obteniendo GPS y calculando ruta de calles online…';
    try {
      const current = await this.geolocation.getCurrentPosition();
      const currentLatitude = current.l;
      const currentLongitude = current.n;
      if (typeof currentLatitude !== 'number' || !Number.isFinite(currentLatitude) ||
          typeof currentLongitude !== 'number' || !Number.isFinite(currentLongitude)) {
        throw new Error('No se pudo obtener una posición GPS válida.');
      }
      const currentPoint = {latitude: currentLatitude, longitude: currentLongitude};
      const routes = await this.tripPlanning.calculateDrivingRoutes(
        currentPoint, {latitude, longitude}, 1,
      );
      const route = routes[0];
      if (!route || route.geometry.coordinates.length < 2) throw new Error('El motor online no devolvió una ruta navegable hasta el destino.');
      const points = route.geometry.coordinates.map(([longitudeValue, latitudeValue]) => ({
        lat: Number(latitudeValue), lng: Number(longitudeValue),
      }));
      await this.navigation.startRoute('Hacia ' + name, [points], route.turnHints ?? [], {activityType: 'driving'});
      this.navigationStatusText = 'Navegación por calles iniciada hacia ' + name + '. ' +
        (route.turnHints?.length ? route.turnHints.length + ' indicaciones de giro cargadas.' : 'El navegador usará las curvas detectadas en la geometría.');
    } catch (error) {
      this.navigationStatusText = error instanceof Error ? error.message : String(error);
    }
  }

  private async navigateOfflineToCoordinates(
    name: string,
    latitude: number,
    longitude: number,
    activities: string[],
  ): Promise<void> {
    this.navigationStatusText = 'Obteniendo ubicación GPS y comprobando la cobertura BRouter offline…';
    try {
      if (!this.brouter.isSupported()) {
        throw new Error('La navegación offline a destinos está disponible en Android.');
      }
      const current = await this.geolocation.getCurrentPosition();
      const currentLatitude = current.l;
      const currentLongitude = current.n;
      if (typeof currentLatitude !== 'number' || !Number.isFinite(currentLatitude) ||
          typeof currentLongitude !== 'number' || !Number.isFinite(currentLongitude)) {
        throw new Error('No se pudo obtener una posición GPS válida para calcular la ruta.');
      }
      const routerStatus = await this.brouter.getStatus();
      if (!routerStatus || !routerStatus.ready || routerStatus.regions.length === 0) {
        throw new Error('No hay regiones BRouter instaladas. Importá un paquete regional .rd5 desde Mapas sin conexión.');
      }
      const region = routerStatus.regions.find(candidate =>
        currentLongitude >= candidate.west && currentLongitude <= candidate.east &&
        currentLatitude >= candidate.south && currentLatitude <= candidate.north &&
        longitude >= candidate.west && longitude <= candidate.east &&
        latitude >= candidate.south && latitude <= candidate.north,
      );
      if (!region) {
        throw new Error('No hay cobertura BRouter offline instalada que incluya tu posición GPS y este destino. No se enviará tu ubicación a un servicio externo.');
      }
      if (activities.some(value =>
        ['driving', 'motorcycling', 'four-wheel-drive', 'canoe', 'kayak', 'on-water'].includes(value)
      )) {
        throw new Error('Este destino está asociado a una actividad motorizada o acuática. Para vehículos, usá una ruta seleccionada en Planificar un viaje; BRouter offline ofrece perfiles de trekking y bicicleta.');
      }
      const profile: RastroxBRouterProfile = activities.some(value =>
        ['mountain-biking', 'mtb', 'moutain-biking'].includes(value)
      ) ? 'mtb' : activities.some(value =>
        ['gravel-biking', 'gravel'].includes(value)
      ) ? 'gravel' : activities.some(value =>
        ['road-biking', 'cycling', 'biking'].includes(value)
      ) ? 'fastbike' : 'trekking';
      if (!routerStatus.profiles.includes(profile)) {
        throw new Error('El perfil offline ' + profile + ' no está instalado en este dispositivo.');
      }
      this.navigationStatusText = 'Calculando una ruta ' + profile + ' con datos offline de ' + region.name + '…';
      const result = await this.brouter.calculateRoute({
        startLat: currentLatitude,
        startLon: currentLongitude,
        endLat: latitude,
        endLon: longitude,
        regionId: region.id,
        profile,
        timeoutSeconds: 45,
      });
      const featureCollection = JSON.parse(result.geojson) as {
        features?: Array<{geometry?: {type?: string; coordinates?: unknown}}>;
      };
      const feature = featureCollection.features?.find(value =>
        value.geometry?.type === 'LineString' && Array.isArray(value.geometry.coordinates),
      );
      const coordinates = feature?.geometry?.coordinates as unknown[] | undefined;
      if (!coordinates || coordinates.length < 2) {
        throw new Error('BRouter no devolvió una geometría GPS válida para llegar al destino.');
      }
      const points = coordinates.flatMap(value => {
        if (!Array.isArray(value) || value.length < 2 ||
            typeof value[0] !== 'number' || typeof value[1] !== 'number') return [];
        return [{lat: value[1], lng: value[0]}];
      });
      if (points.length < 2) throw new Error('La ruta offline no tiene suficientes puntos GPS.');
      await this.navigation.startRoute(name, [points], [], {activityType: profile === 'trekking' ? 'walking' : 'cycling'});
      this.navigationStatusText = 'Navegación en vivo iniciada hacia ' + name +
        '. GPS y voz en español latinoamericano; seguimiento disponible sin Internet.';
    } catch (error) {
      this.navigationStatusText = error instanceof Error ? error.message : String(error);
    }
  }

  goToDestination(destination: SavedDestination): void {
    this.map?.goTo(destination.latitude, destination.longitude, 16);
  }

  async deleteDestination(destination: SavedDestination): Promise<void> {
    const text = this.i18n.texts.pages.rastrox_destinations;
    const alert = await this.alerts.create({
      header: text.delete_title,
      message: text.confirm_delete.replace('{{1}}', destination.name),
      buttons: [
        {text: text.cancel, role: 'cancel'},
        {
          text: text.delete,
          role: 'destructive',
          handler: () => { this.destinations.delete(destination.id).subscribe(); },
        },
      ],
    });
    await alert.present();
  }

  private newId(): string {
    return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  }
}
