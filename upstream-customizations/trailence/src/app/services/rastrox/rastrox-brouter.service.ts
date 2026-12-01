import { Injectable } from '@angular/core';
import { Capacitor, registerPlugin } from '@capacitor/core';

export type RastroxBRouterProfile = 'trekking' | 'fastbike' | 'gravel' | 'mtb';

export interface RastroxBRouterRegion {
  id: string;
  name: string;
  dataDate: string;
  attribution: string;
  west: number;
  south: number;
  east: number;
  north: number;
  segmentsInstalled: number;
}

export interface RastroxBRouterStatus {
  engineVersion: string;
  profiles: RastroxBRouterProfile[];
  segmentsInstalled: number;
  ready: boolean;
  requiresOfflineSegments: boolean;
  regions: RastroxBRouterRegion[];
}

export interface RastroxBRouterRouteRequest {
  startLat: number;
  startLon: number;
  endLat: number;
  endLon: number;
  regionId?: string;
  profile?: RastroxBRouterProfile;
  timeoutSeconds?: number;
}

export interface RastroxBRouterTurnHint {
  latitude: number;
  longitude: number;
  command: string;
  message: string;
  distanceToNextMeters: number;
  exitNumber: number;
  trackIndex: number;
  angle: number;
}

export interface RastroxBRouterRouteResult {
  geojson: string;
  turnHints: RastroxBRouterTurnHint[];
  profile: RastroxBRouterProfile;
  engineVersion: string;
  regionId: string;
  regionName: string;
  dataDate: string;
  attribution: string;
  distanceMeters: number;
  ascentMeters: number;
  plainAscentMeters: number;
  formattedTime: string;
  linksProcessed: number;
  segmentsUsed: number;
}

interface NativeRastroxBRouterPlugin {
  getStatus(): Promise<RastroxBRouterStatus>;
  calculateRoute(options: RastroxBRouterRouteRequest): Promise<RastroxBRouterRouteResult>;
  importSegmentsPack(): Promise<{
    cancelled: boolean;
    regionId?: string;
    regionName?: string;
    segmentsImported?: number;
    bytesImported?: number;
    attribution?: string;
  }>;
}

const nativeBRouter = registerPlugin<NativeRastroxBRouterPlugin>('RastroxBRouter');

/**
 * Local bridge to the embedded BRouter engine.
 *
 * The bridge never falls back to a remote router. Route calculations are
 * available only on Android and only after regional .rd5 data is installed.
 */
@Injectable({ providedIn: 'root' })
export class RastroxBRouterService {

  public isSupported(): boolean {
    return Capacitor.getPlatform() === 'android';
  }

  public async getStatus(): Promise<RastroxBRouterStatus | undefined> {
    if (!this.isSupported()) return undefined;
    return nativeBRouter.getStatus();
  }

  public async calculateRoute(request: RastroxBRouterRouteRequest): Promise<RastroxBRouterRouteResult> {
    if (!this.isSupported()) {
      throw new Error('El cálculo BRouter local está disponible únicamente en Android.');
    }
    return nativeBRouter.calculateRoute(request);
  }

  public async importSegmentsPack(): Promise<{
    cancelled: boolean;
    regionId?: string;
    regionName?: string;
    segmentsImported?: number;
    bytesImported?: number;
    attribution?: string;
  }> {
    if (!this.isSupported()) {
      throw new Error('La instalación de paquetes BRouter está disponible únicamente en Android.');
    }
    return nativeBRouter.importSegmentsPack();
  }

}
