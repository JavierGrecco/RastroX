import { Injectable, Injector } from '@angular/core';
import { Observable, merge, of, switchMap, map, firstValueFrom } from 'rxjs';
import { Db } from '../database/storage/db';
import { DbTable } from '../database/storage/db-table';

export type SavedDestinationCategory =
  | 'general' | 'waterfall' | 'fishing' | 'boat-access' | 'trailhead'
  | 'viewpoint' | 'camp' | 'water-source' | 'nature-reserve' | 'heritage'
  | 'museum' | 'thematic-park' | 'camping' | 'beach' | 'birding-site'
  | 'mate-point' | 'tea-experience' | 'geological-site' | 'recreation';

export interface DestinationGeography {
  countryCode?: string;
  countryName?: string;
  provinceCode?: string;
  provinceName?: string;
  departmentName?: string;
  localityName?: string;
  regionName?: string;
}

export type DestinationAccess =
  | 'public-confirmed' | 'check-before-visit' | 'private-permission'
  | 'seasonal-or-weather-dependent' | 'unknown';

export interface FishingSpotDetails {
  species?: string;
  bait?: string;
  conditions?: string;
}

export interface FishingSpotVisit {
  id: string;
  visitedAt: number;
  species?: string;
  bait?: string;
  waterLevel?: string;
  conditions?: string;
  catchCount?: number;
  largestCatchCm?: number;
  notes?: string;
}

export interface SavedDestination {
  id: string;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
  /** Provenance of the stored coordinate, independent of the place's source record. */
  coordinateAccuracy?: 'site' | 'approximate';
  coordinateSource?: string;
  createdAt: number;
  updatedAt: number;
  source: 'map' | 'gps' | 'shared-link' | 'manual' | 'catalog' | 'import';
  /** Optional to keep older local records readable. */
  category?: SavedDestinationCategory;
  geography?: DestinationGeography;
  activities?: string[];
  sourceUrl?: string;
  /** Stable link to the seed catalogue record. */
  catalogPlaceId?: string;
  access?: DestinationAccess;
  verification?: 'user' | 'official' | 'community' | 'needs-review';
  /** Private, user-entered rating; never copied from Google or another provider. */
  personalRating?: number;
  personalReview?: string;
  fishingDetails?: FishingSpotDetails;
  fishingVisits?: FishingSpotVisit[];
}

@Injectable({ providedIn: 'root' })
export class SavedDestinationsService {
  private readonly table: DbTable<SavedDestination>;
  private readonly database: Db;

  public readonly destinations$: Observable<SavedDestination[]>;

  constructor(injector: Injector) {
    this.table = new DbTable<SavedDestination>(
      injector,
      'destinations',
      'id, name, createdAt, updatedAt',
      'id',
    );

    // User-scoped and backup-enabled: the anonymous Android profile gets its own
    // local database, and the existing local-files backup system includes it.
    this.database = new Db(
      injector,
      'trailence_rastrox_destinations',
      true,
      false,
      [this.table],
    );

    this.destinations$ = this.table.onStatus$().pipe(
      switchMap(status => {
        if (!status) return of([] as SavedDestination[]);
        return merge(of('initial'), this.table.changed$).pipe(
          switchMap(() => this.table.getAll$()),
          map(items => [...items].sort((a, b) => b.updatedAt - a.updatedAt)),
        );
      }),
    );

    this.database.start();
  }

  getAll(): Promise<SavedDestination[]> {
    return firstValueFrom(this.table.getAll$());
  }

  save(destination: SavedDestination): Observable<SavedDestination> {
    return this.table.setOne$(destination);
  }

  saveMany(destinations: SavedDestination[]): Observable<SavedDestination[]> {
    return this.table.addMany$(destinations);
  }

  delete(id: string): Observable<boolean> {
    return this.table.deleteOne$(id);
  }
}
