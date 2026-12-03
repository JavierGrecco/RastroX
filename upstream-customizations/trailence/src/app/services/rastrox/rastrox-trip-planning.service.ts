import { Injectable } from '@angular/core';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { isNearestPublicStreet, isStreetOnlyReroute, mapOpenRouteServiceTurnType, RastroxStreetRerouteProfile } from './rastrox-road-reroute.utils';
import { buildOpenRouteServiceTurnHints, buildOsrmTurnHints } from './rastrox-trip-guidance.utils';
import type { RastroxTripTurnHint } from './rastrox-trip-guidance.utils';

export type RastroxAiProvider = 'openrouter' | 'gemini' | 'groq' | 'cerebras' | 'deepseek' | 'openai';
export type RastroxTripRoutingProfile = 'driving-car' | 'cycling-regular' | 'foot-walking';

export interface RastroxTripCredentialStatus {
  openRouterConfigured: boolean;
  geminiConfigured: boolean;
  groqConfigured: boolean;
  cerebrasConfigured: boolean;
  deepSeekConfigured: boolean;
  openAiConfigured: boolean;
  tavilyConfigured: boolean;
  openRouteServiceConfigured: boolean;
  secureStoreAvailable: boolean;
}

interface NativeTripPlugin {
  saveCredentials(credentials: {
    geminiApiKey?: string;
    groqApiKey?: string;
    openRouterApiKey?: string;
    cerebrasApiKey?: string;
    deepSeekApiKey?: string;
    openAiApiKey?: string;
    tavilyApiKey?: string;
    openRouteServiceApiKey?: string;
  }): Promise<{saved: boolean}>;
  getCredentialStatus(): Promise<RastroxTripCredentialStatus>;
  clearCredentials(): Promise<{cleared: boolean}>;
  request(request: {
    provider: string;
    path: string;
    method?: 'GET' | 'POST';
    body?: string;
  }): Promise<{status: number; body: string; contentType: string}>;
}

const nativeTrip = registerPlugin<NativeTripPlugin>('RastroxTrip');

export interface RastroxTripSettings {
  providerOrder: RastroxAiProvider[];
  models: Partial<Record<RastroxAiProvider, string>>;
  useAiRanking: boolean;
  useWebResearch: boolean;
  allowPaidFallbacks: boolean;
  maxPois: number;
  searchRadiusMeters: number;
}

export interface RastroxGeoPoint {
  latitude: number;
  longitude: number;
}

export interface RastroxPlaceGeocodingCandidate extends RastroxGeoPoint {
  label: string; name?: string; city?: string; state?: string; country?: string;
  osmType?: string; osmId?: number; osmKey?: string; osmValue?: string;
}

export interface RastroxTripPlace {
  id: string;
  name: string;
  category: string;
  description: string;
  latitude: number;
  longitude: number;
  locality?: string;
  website?: string;
  wikipedia?: string;
  wikidata?: string;
  osmType: string;
  osmId: number;
  tags: Record<string, string>;
  directDistanceFromRouteKm: number;
  source: 'OpenStreetMap';
}

export interface RastroxTripRoute {
  id: string;
  label: string;
  distanceMeters: number;
  durationSeconds: number;
  geometry: GeoJSON.LineString;
  /** Turn instructions returned by the routing engine, snapped to this geometry. */
  turnHints?: RastroxTripTurnHint[];
  summary?: string;
  source: string;
}

export interface RastroxTripPlan {
  originLabel: string;
  destinationLabel: string;
  origin: RastroxGeoPoint;
  destination: RastroxGeoPoint;
  routes: RastroxTripRoute[];
  places: RastroxTripPlace[];
  recommendations: string;
  providerUsed?: RastroxAiProvider;
  sources: {name: string; url: string; note: string}[];
  createdAt: number;
  warnings: string[];
}

interface NativeJsonResult {
  status: number;
  body: string;
  contentType: string;
}

const DEFAULT_SETTINGS: RastroxTripSettings = {
  providerOrder: ['openrouter', 'gemini', 'groq', 'cerebras', 'deepseek', 'openai'],
  models: {
    openrouter: 'openrouter/free',
    deepseek: 'deepseek-flash',
    // Gemini, Groq, Cerebras and OpenAI model names can be set to current
    // available models in settings; provider quotas and model availability change.
  },
  useAiRanking: true,
  useWebResearch: true,
  allowPaidFallbacks: false,
  maxPois: 45,
  searchRadiusMeters: 7000,
};

const SETTINGS_KEY = 'rastrox.trip.settings.v1';

const PROVIDER_PATHS: Record<RastroxAiProvider, string> = {
  openrouter: '/api/v1/chat/completions',
  gemini: '/v1beta/openai/chat/completions',
  groq: '/openai/v1/chat/completions',
  cerebras: '/v1/chat/completions',
  deepseek: '/chat/completions',
  openai: '/v1/chat/completions',
};

const PROVIDER_CONFIGURED_FIELD: Record<RastroxAiProvider, keyof RastroxTripCredentialStatus> = {
  openrouter: 'openRouterConfigured',
  gemini: 'geminiConfigured',
  groq: 'groqConfigured',
  cerebras: 'cerebrasConfigured',
  deepseek: 'deepSeekConfigured',
  openai: 'openAiConfigured',
};

export const RASTROX_AI_PROVIDERS: {
  id: RastroxAiProvider;
  label: string;
  cost: string;
  notes: string;
  defaultFreePriority: number;
}[] = [
  {id: 'openrouter', label: 'OpenRouter · modelos gratuitos', cost: 'Gratis con límites', notes: 'Usa openrouter/free para elegir un modelo gratuito disponible. La cuota free publicada es limitada.', defaultFreePriority: 1},
  {id: 'gemini', label: 'Google Gemini API', cost: 'Nivel gratuito y pago', notes: 'Solo ciertos modelos tienen cuota gratuita. La política de datos del nivel gratuito es distinta a la de pago.', defaultFreePriority: 2},
  {id: 'groq', label: 'GroqCloud', cost: 'Nivel gratuito y pago', notes: 'Cuotas por modelo y cuenta; al agotarse se prueba el siguiente proveedor.', defaultFreePriority: 3},
  {id: 'cerebras', label: 'Cerebras Inference', cost: 'Crédito inicial y pago', notes: 'La oferta publicada incluye crédito inicial; no se asume gratuidad permanente.', defaultFreePriority: 4},
  {id: 'deepseek', label: 'DeepSeek API', cost: 'Pago por tokens / saldo promocional', notes: 'No es gratuito por defecto; deepseek-flash es el modelo económico por defecto.', defaultFreePriority: 5},
  {id: 'openai', label: 'OpenAI API', cost: 'Pago por uso', notes: 'Respaldo opcional; no se usa mientras haya un proveedor anterior disponible.', defaultFreePriority: 6},
];

export class RastroxProviderError extends Error {
  constructor(
    public readonly provider: string,
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'RastroxProviderError';
  }
}

@Injectable({providedIn: 'root'})
export class RastroxTripPlanningService {

  public isSupported(): boolean {
    return Capacitor.getPlatform() === 'android';
  }

  public getSettings(): RastroxTripSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return {...DEFAULT_SETTINGS, models: {...DEFAULT_SETTINGS.models}};
      const value = JSON.parse(raw) as Partial<RastroxTripSettings>;
      const order = Array.isArray(value.providerOrder)
        ? value.providerOrder.filter((p): p is RastroxAiProvider => RASTROX_AI_PROVIDERS.some(v => v.id === p))
        : DEFAULT_SETTINGS.providerOrder;
      const uniqueOrder = [...new Set(order)];
      for (const provider of DEFAULT_SETTINGS.providerOrder) if (!uniqueOrder.includes(provider)) uniqueOrder.push(provider);
      return {
        ...DEFAULT_SETTINGS,
        ...value,
        providerOrder: uniqueOrder,
        models: {...DEFAULT_SETTINGS.models, ...(value.models ?? {})},
      };
    } catch {
      return {...DEFAULT_SETTINGS, models: {...DEFAULT_SETTINGS.models}};
    }
  }

  public saveSettings(settings: Partial<RastroxTripSettings>): RastroxTripSettings {
    const current = this.getSettings();
    const next = {...current, ...settings, models: {...current.models, ...(settings.models ?? {})}};
    next.providerOrder = [...new Set(next.providerOrder.filter(p => RASTROX_AI_PROVIDERS.some(v => v.id === p)))];
    for (const provider of DEFAULT_SETTINGS.providerOrder) if (!next.providerOrder.includes(provider)) next.providerOrder.push(provider);
    next.maxPois = Math.max(10, Math.min(100, Math.round(next.maxPois || 45)));
    next.searchRadiusMeters = Math.max(1500, Math.min(20000, Math.round(next.searchRadiusMeters || 7000)));
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    return next;
  }

  public async saveCredentials(credentials: Parameters<NativeTripPlugin['saveCredentials']>[0]): Promise<void> {
    this.ensureAndroid();
    await nativeTrip.saveCredentials(credentials);
  }

  public async credentialStatus(): Promise<RastroxTripCredentialStatus> {
    this.ensureAndroid();
    return nativeTrip.getCredentialStatus();
  }

  public async clearCredentials(): Promise<void> {
    this.ensureAndroid();
    await nativeTrip.clearCredentials();
  }

  public async geocode(query: string): Promise<{label: string; point: RastroxGeoPoint}> {
    const value = query.trim();
    if (!value) throw new Error('Ingresá una localidad, dirección o lugar.');
    const path = '/api/?q=' + encodeURIComponent(value) + '&limit=1';
    const response = await this.request('photon', path, 'GET');
    this.assertSuccess('Photon', response);
    const data = JSON.parse(response.body) as {features?: {properties?: {name?: string; city?: string; state?: string; country?: string}; geometry?: {coordinates?: number[]}}[]};
    const feature = data.features?.[0];
    const coords = feature?.geometry?.coordinates;
    if (!coords || coords.length < 2) throw new Error('No se encontró la ubicación: ' + value);
    const props = feature?.properties ?? {};
    return {
      label: [props.name, props.city, props.state, props.country].filter(Boolean).join(', ') || value,
      point: {longitude: Number(coords[0]), latitude: Number(coords[1])},
    };
  }

  public async searchPlaceLocations(query: string, limit = 5): Promise<RastroxPlaceGeocodingCandidate[]> {
    const value = query.trim();
    if (!value) throw new Error('Ingresá el nombre y la localidad del lugar para ubicarlo.');
    const safeLimit = Math.max(1, Math.min(8, Math.round(limit)));
    const response = await this.request('photon', '/api/?q=' + encodeURIComponent(value) + '&limit=' + safeLimit, 'GET');
    this.assertSuccess('Photon', response);
    const data = JSON.parse(response.body) as {
      features?: {properties?: {
        name?: string; city?: string; district?: string; county?: string; state?: string; country?: string;
        osm_type?: string; osm_id?: number; osm_key?: string; osm_value?: string;
      }; geometry?: {coordinates?: number[]}}[];
    };
    return (data.features ?? []).flatMap(feature => {
      const coords = feature.geometry?.coordinates;
      if (!coords || coords.length < 2) return [];
      const longitude = Number(coords[0]), latitude = Number(coords[1]);
      if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
          !Number.isFinite(longitude) || Math.abs(longitude) > 180) return [];
      const properties = feature.properties ?? {};
      const name = properties.name?.trim();
      const city = properties.city?.trim() || properties.district?.trim() || properties.county?.trim();
      const label = [name, city, properties.state?.trim(), properties.country?.trim()].filter(Boolean).join(', ') || value;
      const rawType = properties.osm_type?.toUpperCase();
      const osmType = rawType === 'N' ? 'node' : rawType === 'W' ? 'way' : rawType === 'R' ? 'relation' : properties.osm_type;
      return [{
        latitude, longitude, label, name, city, state: properties.state?.trim(), country: properties.country?.trim(),
        osmType, osmId: Number.isFinite(Number(properties.osm_id)) ? Number(properties.osm_id) : undefined,
        osmKey: properties.osm_key, osmValue: properties.osm_value,
      }];
    });
  }

  public async calculateDrivingRoutes(
    origin: RastroxGeoPoint,
    destination: RastroxGeoPoint,
    alternatives = 3,
  ): Promise<RastroxTripRoute[]> {
    return this.calculateRoutes(origin, destination, 'driving-car', alternatives);
  }

  public async calculateRoutes(
    origin: RastroxGeoPoint,
    destination: RastroxGeoPoint,
    profile: RastroxTripRoutingProfile,
    alternatives = 3,
  ): Promise<RastroxTripRoute[]> {
    const status = await this.credentialStatus();
    if (status.openRouteServiceConfigured) {
      try {
        const response = await this.request('ors', '/openrouteservice/v2/directions/' + profile + '/geojson', 'POST', JSON.stringify({
          coordinates: [
            [origin.longitude, origin.latitude],
            [destination.longitude, destination.latitude],
          ],
          instructions: true,
          elevation: false,
          ...(profile === 'driving-car' ? {
            alternative_routes: {
              target_count: Math.max(1, Math.min(3, alternatives)),
              share_factor: 0.6,
              weight_factor: 1.4,
            },
          } : {}),
        }));
        this.assertSuccess('HeiGIT / openrouteservice', response);
        const data = JSON.parse(response.body) as {
          features?: {
            geometry?: {type: string; coordinates?: number[][]};
            properties?: {summary?: {distance?: number; duration?: number}; segments?: {steps?: unknown[]}[]; extras?: unknown};
          }[];
        };
        const routes: RastroxTripRoute[] = (data.features ?? []).flatMap((feature, index) => {
          const coords = feature.geometry?.coordinates;
          if (!coords || coords.length < 2) return [];
          const summary = feature.properties?.summary;
          return [{
            id: 'ors-' + (index + 1),
            label: index === 0 ? 'Ruta principal' : 'Alternativa ' + (index + 1),
            distanceMeters: Number(summary?.distance ?? 0),
            durationSeconds: Number(summary?.duration ?? 0),
            geometry: {type: 'LineString', coordinates: coords},
            turnHints: buildOpenRouteServiceTurnHints(feature.properties?.segments, coords),
            summary: 'Calculada por HeiGIT con datos de OpenStreetMap',
            source: 'HeiGIT openrouteservice · OpenStreetMap',
          }];
        });
        if (routes.length > 0) return routes;
      } catch (error) {
        if (profile !== 'driving-car') {
          throw new Error('No se pudo calcular con OpenRouteService para el perfil ' + profile + '. Para caminar o bicicleta configurá OpenRouteService o calculá offline con BRouter. ' + (error instanceof Error ? error.message : String(error)));
        }
        // Driving continues to the independent public OSRM demonstration endpoint.
      }
    } else if (profile !== 'driving-car') {
      throw new Error('El ruteo a pie o en bicicleta requiere OpenRouteService o una ruta offline BRouter. OSRM público solo se usa para conducción.');
    }

    // OSRM public demo fallback: useful for personal low-volume planning,
    // but not an offline engine or a guaranteed production service.
    const coordinates = origin.longitude + ',' + origin.latitude + ';' +
      destination.longitude + ',' + destination.latitude;
    const path = '/route/v1/driving/' + coordinates +
      '?alternatives=' + Math.max(1, Math.min(3, alternatives)) +
      '&overview=full&geometries=geojson&steps=true';
    const response = await this.request('osrm', path, 'GET');
    this.assertSuccess('OSRM public demo', response);
    const data = JSON.parse(response.body) as {
      code?: string;
      routes?: {distance?: number; duration?: number; geometry?: {type: string; coordinates?: number[][]}; legs?: unknown[]}[];
    };
    const routes: RastroxTripRoute[] = (data.routes ?? []).flatMap((route, index) => {
      const coords = route.geometry?.coordinates;
      if (!coords || coords.length < 2) return [];
      return [{
        id: 'osrm-' + (index + 1),
        label: index === 0 ? 'Ruta principal (OSRM)' : 'Alternativa OSRM ' + (index + 1),
        distanceMeters: Number(route.distance ?? 0),
        durationSeconds: Number(route.duration ?? 0),
        geometry: {type: 'LineString', coordinates: coords},
        turnHints: buildOsrmTurnHints(route.legs),
        summary: 'Ruta de demostración; comprobar antes de viajar',
        source: 'OSRM demo · OpenStreetMap',
      }];
    });
    if (routes.length === 0) throw new Error('No se pudo calcular una ruta. Configurá HeiGIT/openrouteservice o reintentá más tarde.');
    return routes;
  }

  public async calculateDetour(
    origin: RastroxGeoPoint,
    destination: RastroxGeoPoint,
    waypoint: RastroxGeoPoint,
    profile: RastroxTripRoutingProfile = 'driving-car',
  ): Promise<RastroxTripRoute> {
    const status = await this.credentialStatus();
    if (status.openRouteServiceConfigured) {
      try {
        const response = await this.request('ors', '/openrouteservice/v2/directions/' + profile + '/geojson', 'POST', JSON.stringify({
          coordinates: [
            [origin.longitude, origin.latitude],
            [waypoint.longitude, waypoint.latitude],
            [destination.longitude, destination.latitude],
          ],
          instructions: true,
          elevation: false,
        }));
        this.assertSuccess('HeiGIT / openrouteservice', response);
        const data = JSON.parse(response.body) as {
          features?: {geometry?: {coordinates?: number[][]}; properties?: {summary?: {distance?: number; duration?: number}; segments?: {steps?: unknown[]}[]}}[];
        };
        const feature = data.features?.[0];
        const coordinates = feature?.geometry?.coordinates;
        if (coordinates && coordinates.length >= 2) {
          return {
            id: 'detour-ors-' + Date.now(),
            label: 'Desvío pasando por el atractivo',
            distanceMeters: Number(feature?.properties?.summary?.distance ?? 0),
            durationSeconds: Number(feature?.properties?.summary?.duration ?? 0),
            geometry: {type: 'LineString', coordinates},
            turnHints: buildOpenRouteServiceTurnHints(feature?.properties?.segments, coordinates),
            source: 'HeiGIT openrouteservice · OpenStreetMap',
          };
        }
      } catch (error) {
        if (profile !== 'driving-car') {
          throw new Error('No se pudo calcular el desvío para el perfil ' + profile + '. ' + (error instanceof Error ? error.message : String(error)));
        }
        // Try OSRM without requiring a key for driving only.
      }
    } else if (profile !== 'driving-car') {
      throw new Error('El cálculo de desvíos a pie o en bicicleta requiere OpenRouteService.');
    }
    const coordinates = [origin, waypoint, destination]
      .map(point => point.longitude + ',' + point.latitude).join(';');
    const path = '/route/v1/driving/' + coordinates + '?overview=full&geometries=geojson&steps=true';
    const response = await this.request('osrm', path, 'GET');
    this.assertSuccess('OSRM public demo', response);
    const data = JSON.parse(response.body) as {
      routes?: {distance?: number; duration?: number; geometry?: {coordinates?: number[][]}; legs?: unknown[]}[];
    };
    const route = data.routes?.[0];
    const geometry = route?.geometry?.coordinates;
    if (!route || !geometry || geometry.length < 2) {
      throw new Error('No se pudo calcular el desvío por carretera para este lugar.');
    }
    return {
      id: 'detour-osrm-' + Date.now(),
      label: 'Desvío pasando por el atractivo',
      distanceMeters: Number(route.distance ?? 0),
      durationSeconds: Number(route.duration ?? 0),
      geometry: {type: 'LineString', coordinates: geometry},
      turnHints: buildOsrmTurnHints(route.legs),
      source: 'OSRM demo · OpenStreetMap',
    };
  }

  public async findPlacesAlongRoutes(
    routes: RastroxTripRoute[],
    destination: RastroxGeoPoint,
  ): Promise<RastroxTripPlace[]> {
    const settings = this.getSettings();
    const samplePoints = routes.slice(0, 3).flatMap(route =>
      this.routeSamplePoints(route.geometry.coordinates, Math.max(8, Math.floor(24 / Math.min(3, routes.length))))
    );
    samplePoints.push(destination);
    const around = samplePoints.map(point => {
      const lat = point.latitude.toFixed(5);
      const lon = point.longitude.toFixed(5);
      const radius = settings.searchRadiusMeters;
      return [
        `nwr(around:${radius},${lat},${lon})["name"]["tourism"];`,
        `nwr(around:${radius},${lat},${lon})["name"]["natural"~"waterfall|beach|hot_spring|cave"];`,
        `nwr(around:${radius},${lat},${lon})["name"]["historic"];`,
        `nwr(around:4500,${lat},${lon})["name"]["amenity"="restaurant"];`,
        `nwr(around:${radius},${lat},${lon})["name"]["leisure"~"nature_reserve|park|beach_resort"];`,
      ].join('\n');
    }).join('\n');
    const query = '[out:json][timeout:45];(\n' + around + '\n);out center tags;';
    let response: NativeJsonResult;
    try {
      response = await this.request('overpass', '/api/interpreter', 'POST', 'data=' + encodeURIComponent(query));
      this.assertSuccess('OpenStreetMap Overpass', response);
    } catch {
      // Public instances are shared; retry once on a second independent endpoint.
      response = await this.request('overpass-alt', '/api/interpreter', 'POST', 'data=' + encodeURIComponent(query));
      this.assertSuccess('OpenStreetMap Overpass alternativo', response);
    }
    const data = JSON.parse(response.body) as {elements?: {
      type: string; id: number; lat?: number; lon?: number; center?: {lat: number; lon: number};
      tags?: Record<string, string>;
    }[]};
    const seen = new Set<string>();
    const places: RastroxTripPlace[] = [];
    for (const element of data.elements ?? []) {
      const tags = element.tags ?? {};
      const coords = element.center ?? {lat: element.lat, lon: element.lon};
      if (!coords || typeof coords.lat !== 'number' || typeof coords.lon !== 'number') continue;
      const name = tags['name']?.trim();
      if (!name) continue;
      const id = element.type + '/' + element.id;
      if (seen.has(id)) continue;
      seen.add(id);
      const category = tags['tourism'] ?? tags['natural'] ?? tags['historic'] ?? tags['amenity'] ?? tags['leisure'] ?? 'point-of-interest';
      const description = [
        tags['description'], tags['cuisine'] ? 'Gastronomía: ' + tags['cuisine'] : undefined,
        tags['opening_hours'] ? 'Horario informado: ' + tags['opening_hours'] : undefined,
      ].filter(Boolean).join(' · ');
      places.push({
        id, name, category, description,
        latitude: coords.lat, longitude: coords.lon,
        website: tags['website'] ?? tags['contact:website'],
        wikipedia: tags['wikipedia'], wikidata: tags['wikidata'],
        osmType: element.type, osmId: element.id, tags,
        directDistanceFromRouteKm: this.minimumDistanceToRouteKm({latitude: coords.lat, longitude: coords.lon}, samplePoints),
        source: 'OpenStreetMap',
      });
    }
    return places
      .sort((a, b) => a.directDistanceFromRouteKm - b.directDistanceFromRouteKm)
      .slice(0, settings.maxPois);
  }

  public async searchWeb(query: string): Promise<{title: string; url: string; content: string; score?: number}[]> {
    const status = await this.credentialStatus();
    if (!status.tavilyConfigured || !this.getSettings().useWebResearch) return [];
    const response = await this.request('tavily', '/search', 'POST', JSON.stringify({
      query,
      search_depth: 'basic',
      topic: 'general',
      max_results: 8,
      include_answer: false,
      include_raw_content: false,
    }));
    this.assertSuccess('Tavily Search', response);
    const data = JSON.parse(response.body) as {
      results?: {title?: string; url?: string; content?: string; score?: number}[];
    };
    return (data.results ?? []).filter(item => item.title && item.url).map(item => ({
      title: item.title!,
      url: item.url!,
      content: (item.content ?? '').slice(0, 1200),
      score: item.score,
    }));
  }

  public async rankPlacesWithAi(
    originLabel: string,
    destinationLabel: string,
    routes: RastroxTripRoute[],
    places: RastroxTripPlace[],
    webSources: {title: string; url: string; content: string; score?: number}[] = [],
  ): Promise<{text: string; provider: RastroxAiProvider}> {
    const candidates = places.map(place => ({
      id: place.id,
      name: place.name,
      category: place.category,
      description: place.description,
      locality: place.locality,
      directDistanceFromRouteKm: Number(place.directDistanceFromRouteKm.toFixed(1)),
      website: place.website,
      wikipedia: place.wikipedia,
    }));
    const prompt = [
      'Eres un planificador de viajes responsable y verificable para RastroX.',
      'Origen: ' + originLabel,
      'Destino: ' + destinationLabel,
      'Rutas alternativas calculadas (no inventes kilómetros): ' + JSON.stringify(routes.map(route => ({
        label: route.label, km: Number((route.distanceMeters / 1000).toFixed(1)),
        hours: Number((route.durationSeconds / 3600).toFixed(1)), source: route.source,
      }))),
      'Lugares detectados desde OpenStreetMap: ' + JSON.stringify(candidates),
      'Investigación web adicional (Tavily; cada URL y fragmento debe citarse al usarlo): ' + JSON.stringify(webSources),
      'Selecciona lugares turísticos, naturaleza, playas, parques, patrimonio, miradores y restaurantes de interés.',
      'Prioriza lugares extraordinarios y bien ubicados, y no escondas atractivos que merezcan un desvío razonable.',
      'Separa lugares cercanos a la ruta de los cercanos al destino.',
      'La distancia indicada en candidatos es línea recta al corredor de ruta, NO kilómetros de desvío en carretera.',
      'Nunca inventes reseñas, puntuaciones, accesos, horarios o datos que no estén en los candidatos o fuentes web.',
      'Distingue datos OSM, datos de las páginas enlazadas e inferencias. Si un dato falta, indícalo.',
      'No presentes un establecimiento como abierto sin información horaria actual verificable.',
      'No llames desvío por carretera al cálculo en línea recta; identifica toda distancia aproximada como tal.',
      'Responde en español, con una lista corta priorizada, explicación del interés y preguntas concretas a verificar.',
    ].join('\n\n');
    const result = await this.askAiWithFallback(prompt);
    return {text: result.text, provider: result.provider};
  }

  public async askAiWithFallback(prompt: string): Promise<{text: string; provider: RastroxAiProvider}> {
    this.ensureAndroid();
    const settings = this.getSettings();
    const credentials = await this.credentialStatus();
    const failures: string[] = [];
    for (const provider of settings.providerOrder) {
      if (!settings.allowPaidFallbacks && (provider === 'cerebras' || provider === 'deepseek' || provider === 'openai')) continue;
      if (!credentials[PROVIDER_CONFIGURED_FIELD[provider]]) continue;
      const model = (settings.models[provider] ?? '').trim() ||
        (provider === 'openrouter' ? 'openrouter/free' : provider === 'deepseek' ? 'deepseek-flash' : '');
      if (!model) {
        failures.push(provider + ': falta elegir el modelo');
        continue;
      }
      try {
        const response = await this.request(provider, PROVIDER_PATHS[provider], 'POST', JSON.stringify({
          model,
          messages: [
            {role: 'system', content: 'Responde en español. No inventes datos; separa hechos de supuestos y cita URLs concretas cuando estén disponibles.'},
            {role: 'user', content: prompt},
          ],
          temperature: 0.2,
          max_tokens: 2500,
        }));
        this.assertSuccess(provider, response);
        const data = JSON.parse(response.body) as {choices?: {message?: {content?: string}}[]};
        const text = data.choices?.[0]?.message?.content?.trim();
        if (!text) throw new Error('El proveedor devolvió una respuesta vacía.');
        return {text, provider};
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        failures.push(provider + ': ' + message);
        // Deliberately continue for missing balance (402), quota/rate limits (429),
        // authentication problems (401), temporary server issues and timeouts.
      }
    }
    throw new Error(failures.length
      ? 'No respondió ningún proveedor de IA configurado. ' + failures.join(' · ')
      : 'No hay claves de IA configuradas. Guardá al menos una clave gratuita o de pago en Configurar APIs.');
  }

  /**
   * A GPS fix is considered eligible only when OpenStreetMap confirms that it
   * lies on a public street class for the selected mode. Paths, tracks and
   * unknown surfaces intentionally do not qualify.
   */
  public async isEligibleForStreetReroute(
    point: RastroxGeoPoint,
    profile: RastroxStreetRerouteProfile,
  ): Promise<boolean> {
    if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude) ||
        Math.abs(point.latitude) > 90 || Math.abs(point.longitude) > 180) return false;
    const lat = point.latitude.toFixed(6);
    const lon = point.longitude.toFixed(6);
    const query = '[out:json][timeout:12];way(around:30,' + lat + ',' + lon +
      ')["highway"];out tags geom;';
    try {
      const response = await this.request(
        'overpass',
        '/api/interpreter',
        'POST',
        'data=' + encodeURIComponent(query),
      );
      this.assertSuccess('OpenStreetMap street verification', response);
      const data = JSON.parse(response.body) as {elements?: unknown[]};
      return isNearestPublicStreet(point.latitude, point.longitude, profile, data.elements ?? [], 15);
    } catch {
      // A failed/empty map lookup must never trigger an assumed road reroute.
      return false;
    }
  }

  /**
   * Calculate a replacement from the current GPS fix to the original
   * destination. Reject the route unless every returned section is a
   * known road/street class (plus cycleways for the cycling profile).
   */
  public async calculateStreetReroute(
    origin: RastroxGeoPoint,
    destination: RastroxGeoPoint,
    profile: RastroxStreetRerouteProfile,
  ): Promise<{
    coordinates: number[][];
    turnHints: {
      latitude: number;
      longitude: number;
      command: string;
      exitNumber: number;
      message: string;
      distanceToNextMeters: number;
      trackIndex: number;
    }[];
    distanceMeters: number;
    durationSeconds: number;
  }> {
    const credentials = await this.credentialStatus();
    if (!credentials.openRouteServiceConfigured) {
      throw new Error('Para recalcular por calles necesitás configurar una clave de OpenRouteService.');
    }
    const response = await this.request(
      'ors',
      '/openrouteservice/v2/directions/' + profile + '/geojson',
      'POST',
      JSON.stringify({
        coordinates: [
          [origin.longitude, origin.latitude],
          [destination.longitude, destination.latitude],
        ],
        instructions: true,
        elevation: false,
        extra_info: ['waytype'],
      }),
    );
    this.assertSuccess('OpenRouteService', response);
    const data = JSON.parse(response.body) as {
      features?: {
        geometry?: {coordinates?: number[][]};
        properties?: {
          summary?: {distance?: number; duration?: number};
          segments?: {steps?: {
            type?: number;
            instruction?: string;
            distance?: number;
            exit_number?: number;
            way_points?: number[];
          }[]}[];
          extras?: {waytypes?: {values?: unknown[]}};
        };
      }[];
    };
    const feature = data.features?.[0];
    const coordinates = feature?.geometry?.coordinates;
    const waytypeValues = feature?.properties?.extras?.waytypes?.values;
    if (!coordinates || coordinates.length < 2) {
      throw new Error('OpenRouteService no devolvió una geometría de ruta válida.');
    }
    if (!isStreetOnlyReroute(profile, waytypeValues)) {
      throw new Error('La alternativa incluye caminos, senderos o tipos de vía no confirmados. Se conserva el recorrido original.');
    }

    const turnHints = (feature.properties?.segments ?? []).flatMap(segment =>
      (segment.steps ?? []).flatMap(step => {
        const trackIndex = Number(step.way_points?.[0] ?? -1);
        const coordinate = coordinates[trackIndex];
        const command = mapOpenRouteServiceTurnType(step.type);
        if (!command || trackIndex < 0 || !coordinate || coordinate.length < 2) return [];
        return [{
          latitude: Number(coordinate[1]),
          longitude: Number(coordinate[0]),
          command,
          exitNumber: Number(step.exit_number ?? 0),
          message: String(step.instruction ?? ''),
          distanceToNextMeters: Math.max(0, Number(step.distance ?? 0)),
          trackIndex,
        }];
      })
    );
    return {
      coordinates,
      turnHints,
      distanceMeters: Number(feature.properties?.summary?.distance ?? 0),
      durationSeconds: Number(feature.properties?.summary?.duration ?? 0),
    };
  }

  private async request(provider: string, path: string, method: 'GET' | 'POST', body = ''): Promise<NativeJsonResult> {
    this.ensureAndroid();
    return nativeTrip.request({provider, path, method, body});
  }

  private assertSuccess(provider: string, result: NativeJsonResult): void {
    if (result.status < 200 || result.status >= 300) {
      let detail = result.body.slice(0, 600);
      try {
        const json = JSON.parse(result.body);
        detail = json.error?.message ?? json.message ?? detail;
      } catch {
        // Keep the bounded response excerpt.
      }
      throw new RastroxProviderError(provider, result.status, provider + ' devolvió HTTP ' + result.status + ': ' + detail);
    }
  }

  private routeSamplePoints(coordinates: number[][], maxSamples: number): RastroxGeoPoint[] {
    if (coordinates.length < 2) return [];
    const step = Math.max(1, Math.ceil(coordinates.length / maxSamples));
    const result: RastroxGeoPoint[] = [];
    for (let i = 0; i < coordinates.length; i += step) {
      const point = coordinates[i];
      if (point?.length >= 2) result.push({longitude: point[0], latitude: point[1]});
    }
    const last = coordinates[coordinates.length - 1];
    if (last?.length >= 2) result.push({longitude: last[0], latitude: last[1]});
    return result;
  }

  private minimumDistanceToRouteKm(point: RastroxGeoPoint, routeSamples: RastroxGeoPoint[]): number {
    let minimum = Number.POSITIVE_INFINITY;
    for (const sample of routeSamples) minimum = Math.min(minimum, this.distanceKm(point, sample));
    return Number.isFinite(minimum) ? minimum : 0;
  }

  private distanceKm(a: RastroxGeoPoint, b: RastroxGeoPoint): number {
    const rad = (value: number) => value * Math.PI / 180;
    const dLat = rad(b.latitude - a.latitude);
    const dLon = rad(b.longitude - a.longitude);
    const lat1 = rad(a.latitude);
    const lat2 = rad(b.latitude);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 6371.0088 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  private ensureAndroid(): void {
    if (!this.isSupported()) {
      throw new Error('La planificación online asistida por APIs está disponible en Android. Los recorridos guardados y los mapas offline siguen funcionando localmente.');
    }
  }

}
