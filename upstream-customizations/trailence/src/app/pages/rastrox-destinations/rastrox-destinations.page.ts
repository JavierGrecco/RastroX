import { ChangeDetectionStrategy, Component, Injector, ViewChild } from '@angular/core';
import * as L from 'leaflet';
import { AlertController, IonButton, IonButtons, IonContent, IonFooter, IonHeader, IonIcon, IonInput, IonItem, IonLabel, IonList, IonModal, IonTextarea, IonTitle, IonToolbar, IonSelect, IonSelectOption } from '@ionic/angular';
import { AsyncPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HeaderComponent } from '@trailence/components/header/header.component';
import { MapComponent } from '@trailence/components/map/map.component';
import { MapElement } from '@trailence/components/map/map-element';
import { GeolocationService } from '@trailence/services/geolocation/geolocation.service';
import { I18nService } from '@trailence/services/i18n/i18n.service';
import { FileService } from '@trailence/services/file/file.service';
import { FishingSpotVisit, SavedDestination, SavedDestinationCategory, SavedDestinationsService } from '@trailence/services/rastrox/saved-destinations.service';
import {
  isValidCoordinates,
  parseDestinationsGeoJson,
  parseSharedLocation,
  serializeDestinationsGeoJson,
} from '@trailence/services/rastrox/saved-destinations.utils';
import { BinaryContent } from '@trailence/utils/binary-content';
import { OpenFileRequest } from '@trailence/services/file/file.interface';
import { Observable, firstValueFrom, map } from 'rxjs';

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
    IonList, IonModal, IonTextarea, IonHeader, IonToolbar, IonTitle, IonFooter, IonSelect, IonSelectOption,
  ],
})
export class RastroxDestinationsPage {
  @ViewChild(MapComponent) private map?: MapComponent;

  public readonly destinations$: Observable<SavedDestination[]>;
  public readonly mapElements$: Observable<MapElement[]>;

  public sharedLocation = '';
  public editorOpen = false;
  public saving = false;
  public formError = '';

  public editing?: SavedDestination;
  public name = '';
  public description = '';
  public category: SavedDestinationCategory = 'general';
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
  ) {
    this.destinations$ = destinations.destinations$;
    this.mapElements$ = this.destinations$.pipe(
      map(items => items.map(item => new SavedDestinationMapElement(item))),
    );
  }

  mapClick(position: L.LatLngLiteral): void {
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
      createdAt: this.editing?.createdAt ?? now,
      updatedAt: now,
      source: this.source,
      category: this.category,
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

  async useCurrentLocation(): Promise<void> {
    try {
      const position = await this.geolocation.getCurrentPosition();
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
      ],
      false,
      () => Promise.resolve(undefined),
      async (_index, _count, _state, _filename, fileContent) => {
        const sourceText = new TextDecoder('utf-8', {fatal: true}).decode(fileContent);
        const imported = parseDestinationsGeoJson(sourceText);
        if (imported.length === 0) return 0;
        await firstValueFrom(this.destinations.saveMany(imported));
        return imported.length;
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
