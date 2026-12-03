import { TrailActivity } from '@trailence/model/dto/trail-activity';

export type PlaceKind =
  | 'waterfall' | 'national-park' | 'provincial-park' | 'municipal-park'
  | 'nature-reserve' | 'biosphere-reserve' | 'protected-landscape' | 'private-reserve'
  | 'heritage' | 'museum' | 'monument' | 'geological-site' | 'viewpoint'
  | 'thematic-park' | 'camping' | 'beach' | 'mate-experience' | 'tea-experience'
  | 'birding-site' | 'recreation' | 'cave' | 'town';

export type PlaceAccess =
  | 'public-confirmed' | 'check-before-visit' | 'private-permission'
  | 'seasonal-or-weather-dependent' | 'unknown';

export type PlaceVerification =
  | 'official-tourism' | 'official-conservation' | 'public-document'
  | 'regional-reference' | 'needs-location-review';

export interface PlaceSource {
  name: string;
  url: string;
  checkedAt: string;
}

export interface PlaceGeography {
  countryCode: string;
  countryName: string;
  provinceCode?: string;
  provinceName?: string;
  departmentName?: string;
  localityName?: string;
  tourismRegion?: string;
}

export interface CatalogPlace {
  id: string;
  name: string;
  aliases?: string[];
  kind: PlaceKind;
  summary: string;
  geography: PlaceGeography;
  latitude?: number;
  longitude?: number;
  coordinateAccuracy?: 'site' | 'approximate';
  coordinateSource?: string;
  activities: string[];
  tags: string[];
  access: PlaceAccess;
  verification: PlaceVerification;
  sources: PlaceSource[];
  note?: string;
}

const CHECKED = '2026-11-30';
const TOURISM = 'https://misiones.tur.ar/rincones-turisticos/';
const PARKS = 'https://misiones.tur.ar/travesia-por-parques-y-reservas/';
const RESERVES = 'https://ecologia.misiones.gob.ar/corredor-verde/';
const FALLS_INDEX = 'https://misiones.com.ar/mejores/cataratas/';
const PARKS_INDEX = 'https://misiones.com.ar/mejores/parques/';
const HERITAGE_INDEX = 'https://misiones.com.ar/mejores/patrimonio/';
const TOURISM_INFO = 'https://misiones.tur.ar/informes/';
const CULTURE = 'https://www.argentina.gob.ar/jefatura/turismo/viaja-por-argentina/visitar-las-misiones-jesuiticas-de-los-guaranies';

const MIS: PlaceGeography = {
  countryCode: 'AR',
  countryName: 'Argentina',
  provinceCode: 'AR-N',
  provinceName: 'Misiones',
};

function makePlace(
  id: string,
  name: string,
  kind: PlaceKind,
  localityName: string | undefined,
  tourismRegion: string,
  summary: string,
  options: Partial<CatalogPlace> = {},
): CatalogPlace {
  const source = options.sources?.[0] ?? {name: 'Ministerio de Turismo de Misiones', url: TOURISM, checkedAt: CHECKED};
  return {
    id, name, kind, summary,
    geography: {
      ...MIS,
      localityName,
      tourismRegion,
    },
    activities: ['visiting', 'photography'],
    tags: [],
    access: 'check-before-visit',
    verification: 'official-tourism',
    sources: [source],
    ...options,
  };
}

function fall(id: string, name: string, locality: string | undefined, region: string, summary: string, options: Partial<CatalogPlace> = {}): CatalogPlace {
  return makePlace(id, name, 'waterfall', locality, region, summary, {
    activities: ['hiking', 'nature', 'photography'],
    tags: ['salto', 'cascada', 'agua'],
    access: 'check-before-visit',
    ...options,
  });
}

function park(id: string, name: string, kind: PlaceKind, locality: string | undefined, region: string, summary: string, options: Partial<CatalogPlace> = {}): CatalogPlace {
  return makePlace(id, name, kind, locality, region, summary, {
    activities: ['nature', 'hiking', 'birdwatching', 'photography'],
    tags: ['área natural protegida', 'selva paranaense'],
    access: 'check-before-visit',
    verification: 'regional-reference',
    sources: [{name: 'Misiones.com.ar · Parques y reservas', url: PARKS_INDEX, checkedAt: CHECKED}],
    ...options,
  });
}

/**
 * Catálogo base curado para Misiones.
 *
 * No es una copia de Google Maps ni de Wikiloc. Las fichas conservan el enlace
 * a sus fuentes. Si no hay coordenada fiable, queda sin pin hasta geocodificar
 * con una fuente OSM/autoridad o hasta que el usuario la ubique.
 */
export const MISIONES_PLACE_CATALOG: CatalogPlace[] = [
  // Saltos y cascadas del inventario provincial 2026 y del relevamiento regional.
  fall('iguazu-cataratas', 'Cataratas del Iguazú', 'Puerto Iguazú', 'Iguazú', 'Sistema de grandes cascadas del río Iguazú, dentro del Parque Nacional Iguazú y Patrimonio Mundial.', {access: 'public-confirmed', verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/iguazu/', checkedAt: CHECKED}]}),
  fall('iguazu-garganta-diablo', 'Garganta del Diablo', 'Puerto Iguazú', 'Iguazú', 'Sector emblemático de las Cataratas del Iguazú; acceso sujeto a los circuitos y pasarelas habilitados.', {access: 'public-confirmed', verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('iguazu-mbocay', 'Salto Mbocay', 'Puerto Iguazú', 'Iguazú', 'Salto de agua en el entorno selvático de Puerto Iguazú.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('iguazu-bossetti', 'Salto Bossetti', 'Puerto Iguazú', 'Iguazú', 'Uno de los saltos del circuito inferior del Parque Nacional Iguazú.', {access: 'public-confirmed', verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('iguazu-dos-hermanas', 'Salto Dos Hermanas (Iguazú)', 'Puerto Iguazú', 'Iguazú', 'Saltos gemelos en el circuito inferior de las Cataratas del Iguazú.', {access: 'public-confirmed', verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('posadas-costanera', 'Cascada de la Costanera', 'Posadas', 'Posadas y alrededores', 'Cascada artificial sobre la costanera de Posadas.', {kind: 'waterfall', verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('colonia-polana-solito', 'Salto El Solito', 'Colonia Polana', 'Ruinas Jesuíticas', 'Salto de agua en el entorno de Colonia Polana.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('capiovi-salto', 'Salto Capioví', 'Capioví', 'Alto Paraná', 'Salto rodeado de selva, próximo al corredor de la RN 12.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('jardin-tabay', 'Saltos del Tabay', 'Jardín América', 'Alto Paraná', 'Parque municipal con saltos, piletones naturales, camping y servicios.', {access: 'public-confirmed', verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: TOURISM, checkedAt: CHECKED}]}),
  fall('terciados-fortalecita', 'Salto La Fortalecita', 'Colonia Paraíso / San Pedro', 'Alto Uruguay', 'Salto natural sobre el arroyo Fortaleza, dentro de un complejo turístico y camping.', {aliases: ['Salto Fortalecita'], access: 'check-before-visit', verification: 'official-tourism'}),
  fall('san-alberto-tres-mayo', 'Salto Tres de Mayo', 'San Alberto', 'Alto Paraná', 'Salto de agua en la zona de San Alberto.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('salto-encantado-principal', 'Salto Encantado', 'Aristóbulo del Valle / Salto Encantado', 'Sierras Centrales', 'Gran salto del valle del Cuñá Pirú, dentro del parque provincial y su red de senderos y miradores.', {access: 'public-confirmed', verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/encantado/', checkedAt: CHECKED}]}),
  fall('guarani-krysiuk', 'Salto Krysiuk', 'Guaraní', 'Sierras Centrales', 'Complejo de saltos, piletones y espacios recreativos del municipio de Guaraní.', {aliases: ['Salto Krisiuk', 'Krysiuk'], verification: 'official-tourism'}),
  fall('colonia-alberdi-dos-hermanas', 'Salto Dos Hermanas (Colonia Alberdi)', 'Colonia Alberdi', 'Sierras Centrales', 'Salto de agua identificado en la zona de Colonia Alberdi; verificar titularidad y acceso.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('campo-ramon-la-cascada', 'Salto La Cascada', 'Campo Ramón / Guaraypo', 'Sierras Centrales', 'Salto agreste; fuentes locales indican quinchos y espacio de camping, sujeto a disponibilidad.', {verification: 'official-tourism'}),
  fall('gobernador-lopez-pepe', 'Salto Pepe', 'Gobernador López', 'Sierras Centrales', 'Salto de agua de la zona de Gobernador López.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('aristobulo-lagarto', 'Salto El Lagarto', 'Aristóbulo del Valle', 'Sierras Centrales', 'Salto de agua de la zona de Aristóbulo del Valle.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('panambi-paca', 'Salto Paca', 'Panambí', 'Sierras Centrales', 'Atractivo natural de Panambí, con paisaje para recreación y avistaje; consultar acceso vigente.', {verification: 'official-tourism'}),
  fall('campo-grande-chavez', 'Salto Chávez', 'Campo Grande / Paraje Fontana', 'Sierras Centrales', 'Balneario municipal sobre el arroyo Acaraguá, con servicios mínimos y sector de camping.', {verification: 'official-tourism'}),
  fall('florentino-ameghino-carpes', 'Salto Carpess', 'Florentino Ameghino / San Javier', 'Sierras Centrales', 'Cascada con cabañas y servicios de camping; verificar disponibilidad del predio.', {aliases: ['Salto Carpes'], verification: 'official-tourism'}),
  fall('salto-encantado-piedras-blancas', 'Salto Piedras Blancas', 'Aristóbulo del Valle', 'Sierras Centrales', 'Cascada sobre el arroyo Alegre y entorno de rocas blancas; existe un agrocamping asociado.', {verification: 'official-tourism'}),
  fall('dos-mayo-misterioso', 'Salto Misterioso', 'Dos de Mayo', 'Sierras Centrales', 'Salto de agua registrado en relevamientos regionales; confirmar acceso y ubicación exacta.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('cuna-piru-saltos', 'Saltos del Cuñá Pirú', 'Paraje Los Teales / Ruiz de Montoya', 'Sierras Centrales', 'Salto y arroyo dentro del corredor del Cuñá Pirú; no confundir con el Parque Provincial Salto Encantado.', {verification: 'official-tourism'}),
  fall('paraje-chaton-kinas', 'Salto Kinas', 'Paraje El Chatón', 'Sierras Centrales', 'Salto de agua del Paraje El Chatón, con acceso a verificar.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('campo-ramon-teodoro-cuenca', 'Salto Teodoro Cuenca', 'Campo Ramón', 'Sierras Centrales', 'Predio familiar con salto, parrillas, cantina, quinchos y zona de camping.', {verification: 'official-tourism'}),
  fall('aristobulo-alegre', 'Salto Alegre', 'Aristóbulo del Valle', 'Sierras Centrales', 'Caída sobre el arroyo Alegre, en un entorno agreste. Las fuentes regionales presentan diferencias en la altura informada.', {verification: 'regional-reference', latitude: -27.13159, longitude: -54.82739, coordinateAccuracy: 'approximate', coordinateSource: 'Misiones.com.ar · ficha Salto Alegre', sources: [{name: 'Misiones.com.ar · Salto Alegre', url: 'https://misiones.com.ar/lugar/salto-alegre/', checkedAt: CHECKED}]}),
  fall('salto-encantado-escondido', 'Salto Escondido', 'Salto Encantado', 'Sierras Centrales', 'Salto menor dentro del Parque Provincial Salto Encantado, asociado a un sendero que también llega al Salto Acutí. Verificar habilitación en el ingreso.', {verification: 'regional-reference', latitude: -27.06236, longitude: -54.82921, coordinateAccuracy: 'approximate', coordinateSource: 'Misiones.com.ar · ficha Salto Escondido', sources: [{name: 'Misiones.com.ar · Salto Escondido', url: 'https://misiones.com.ar/lugar/salto-escondido/', checkedAt: CHECKED}]}),
  fall('salto-encantado-acuti', 'Salto Acutí', 'Salto Encantado', 'Sierras Centrales', 'Cascada menor dentro del Parque Provincial Salto Encantado; confirmar sendero habilitado.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('el-soberbio-mocona', 'Saltos del Moconá', 'El Soberbio', 'Moconá y Alto Uruguay', 'Cascadas longitudinales sobre el río Uruguay dentro del Parque Provincial Moconá y la Reserva de Biosfera Yabotí.', {aliases: ['Moconá'], access: 'seasonal-or-weather-dependent', verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/mocona/', checkedAt: CHECKED}], note: 'La navegación y la visibilidad de los saltos dependen del nivel del río y de condiciones operativas. Revisar avisos antes de viajar.'}),
  fall('san-vicente-taruma', 'Salto Tarumá', 'San Vicente', 'Moconá y Alto Uruguay', 'Salto de agua del corredor de San Vicente.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('el-soberbio-paraiso', 'Salto Paraíso', 'El Soberbio', 'Moconá y Alto Uruguay', 'Salto de agua del corredor de El Soberbio; confirmar acceso.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('san-vicente-chorro', 'Salto El Chorro', 'San Vicente', 'Moconá y Alto Uruguay', 'Salto de agua de la zona de San Vicente.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),
  fall('san-vicente-mayno', 'Salto El Maynó', 'San Vicente', 'Moconá y Alto Uruguay', 'Salto de más de 40 metros dentro de una reserva ecológica privada, con propuestas de naturaleza y alojamiento.', {aliases: ['El Mayno', 'Salto Maynó'], access: 'private-permission', verification: 'official-tourism'}),
  fall('san-pedro-molino', 'Salto El Molino', 'San Pedro', 'Selva y frontera norte', 'Salto de agua en la zona de San Pedro; confirmar predio y acceso.', {verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Saltos y cascadas', url: FALLS_INDEX, checkedAt: CHECKED}]}),

  // Additional public, municipal and local records found beyond the 34-item index.
  fall('san-vicente-rosa-mistica', 'Salto Rosa Mística', 'San Vicente', 'Moconá y Alto Uruguay', 'Salto agreste a unos 3 km de la RP 13; el descenso es exigente y no tiene servicios.', {access: 'private-permission', verification: 'official-tourism', note: 'Consultar permiso y acceso. Llevar agua, calzado y prever el último tramo a pie.'}),
  fall('san-vicente-bella-vista', 'Salto Bella Vista', 'San Vicente', 'Moconá y Alto Uruguay', 'Salto y arroyo con camping, proveeduría y cabañas según la ficha provincial.', {verification: 'official-tourism'}),
  fall('jardin-america-cuna-piru', 'Salto del Cuñá Pirú (Camping Municipal)', 'Ruiz de Montoya', 'Sierras Centrales', 'Camping municipal sobre el arroyo Cuñá Pirú, con pileta natural, vegetación y acceso por rutas pavimentadas.', {aliases: ['Salto Cuña Pirú'], verification: 'official-tourism'}),
  fall('dos-mayo-orquideas', 'Salto Orquídeas', 'Dos de Mayo', 'Sierras Centrales', 'Salto de unos 11 m según la ficha provincial. La entrada se realiza por un predio privado y puede requerir pago.', {aliases: ['Salto Orquidea'], access: 'private-permission', verification: 'official-tourism'}),
  fall('dos-mayo-caracol', 'Salto Caracol', 'Dos de Mayo', 'Sierras Centrales', 'Salto agreste, sin servicios, a unos 18 km de la RN 14 según la ficha provincial.', {access: 'private-permission', verification: 'official-tourism'}),
  fall('obera-berrondo', 'Salto Berrondo', 'Oberá', 'Sierras Centrales', 'Complejo turístico con salto de unos 13 m, lago y actividades recreativas.', {verification: 'official-tourism'}),
  fall('panambi-mborore', 'Cerro / Peñón Mbororé', 'Panambí', 'Sierras Centrales', 'Paisaje protegido de valor natural, cultural e histórico sobre el corredor costero del río Uruguay.', {kind: 'protected-landscape', verification: 'official-tourism', activities: ['hiking', 'nature', 'birdwatching', 'photography', 'heritage']}),
  fall('campo-grande-chavez-municipal', 'Balneario municipal Salto Chávez', 'Campo Grande', 'Sierras Centrales', 'Balneario sobre el arroyo Acaraguá con mesas, parrillas y camping básico.', {kind: 'recreation', verification: 'official-tourism', activities: ['swimming', 'camping', 'picnic', 'nature']}),
  fall('general-alvear-puma', 'Salto del Puma', 'General Alvear', 'Sierras Centrales', 'Salto dentro del emprendimiento rural Granja La Lechuza, con propuesta de agroturismo.', {verification: 'official-tourism', access: 'private-permission', activities: ['hiking', 'nature', 'agrotourism', 'photography']}),
  fall('leandro-n-alem-oasis', 'Salto Oasis', 'Leandro N. Alem', 'Sur y Ruta de la Yerba Mate', 'Salto agreste a unos 11 km del centro de Leandro N. Alem; la ficha provincial indica que no posee servicios básicos.', {verification: 'official-tourism', access: 'check-before-visit'}),
  fall('san-javier-carpess', 'Salto Carpess', 'Florentino Ameghino / San Javier', 'Sur y Ruta de la Yerba Mate', 'Cascada con cabañas, cantina, quinchos, parrillas, sanitarios y duchas.', {aliases: ['Salto Carpes'], verification: 'official-tourism'}),
  fall('dos-mayo-golondrina', 'Salto Golondrina', 'Dos de Mayo', 'Sierras Centrales', 'Salto registrado por el Ministerio de Turismo; acceso por camino terrado en RN 14 km 1250.', {verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/salto-golondrina/', checkedAt: CHECKED}], access: 'check-before-visit'}),
  fall('dos-mayo-saltito', 'Represa / Salto El Saltito', 'Dos de Mayo', 'Sierras Centrales', 'Atractivo incluido por el área de turismo municipal de Dos de Mayo.', {verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones · Informes', url: TOURISM_INFO, checkedAt: CHECKED}]}),
  fall('dos-mayo-h-rolon', 'Salto H. Rolón', 'Dos de Mayo', 'Sierras Centrales', 'Salto de la zona de Dos de Mayo citado por un relevamiento turístico regional.', {verification: 'regional-reference', sources: [{name: 'MisionesTurismo.com.ar', url: 'https://www.misionesturismo.com.ar/regiones/saltos-cascadas.htm', checkedAt: CHECKED}]}),
  fall('san-vicente-guiray', 'Salto Guiray', 'San Vicente', 'Moconá y Alto Uruguay', 'Atractivo de la región de saltos y cascadas de San Vicente; ubicación puntual y acceso por confirmar.', {verification: 'regional-reference', sources: [{name: 'MisionesTurismo.com.ar', url: 'https://www.misionesturismo.com.ar/regiones/saltos-cascadas.htm', checkedAt: CHECKED}]}),
  fall('san-vicente-siete-pisos', 'Salto 7 Pisos', 'San Vicente', 'Moconá y Alto Uruguay', 'Salto de la región de San Vicente; confirmar ubicación exacta y condiciones de visita.', {verification: 'regional-reference', sources: [{name: 'MisionesTurismo.com.ar', url: 'https://www.misionesturismo.com.ar/regiones/saltos-cascadas.htm', checkedAt: CHECKED}]}),
  fall('colonia-aurora-ciervas', 'Salto Las Ciervas', 'Colonia Aurora', 'Moconá y Alto Uruguay', 'Salto de la zona de Colonia Aurora, en un corredor de arroyos y balnearios.', {verification: 'regional-reference', sources: [{name: 'MisionesTurismo.com.ar', url: 'https://www.misionesturismo.com.ar/regiones/saltos-cascadas.htm', checkedAt: CHECKED}]}),
  fall('veinticinco-mayo-pindayti', 'Salto Pindaytí', '25 de Mayo', 'Moconá y Alto Uruguay', 'Salto de la zona de 25 de Mayo; confirmar acceso y predio.', {verification: 'regional-reference', sources: [{name: 'MisionesTurismo.com.ar', url: 'https://www.misionesturismo.com.ar/regiones/saltos-cascadas.htm', checkedAt: CHECKED}]}),
  fall('veinticinco-mayo-lontra', 'Salto Lontra', '25 de Mayo', 'Moconá y Alto Uruguay', 'Salto del corredor de 25 de Mayo; ubicación exacta pendiente de revisión.', {verification: 'regional-reference', sources: [{name: 'MisionesTurismo.com.ar', url: 'https://www.misionesturismo.com.ar/regiones/saltos-cascadas.htm', checkedAt: CHECKED}]}),
  fall('guarani-sak', 'Salto Sak', 'Guaraní', 'Sierras Centrales', 'Atractivo natural citado junto con los saltos Krysiuk, Sokalski, Bielakowicz y Samambaya.', {verification: 'public-document', sources: [{name: 'Cámara de Diputados de la Nación · proyecto 288888', url: 'https://rest.hcdn.gob.ar/web/proyectos/288888/adjuntos/61098', checkedAt: CHECKED}], access: 'check-before-visit'}),
  fall('guarani-sokalski', 'Salto Sokalski', 'Guaraní', 'Sierras Centrales', 'Salto emblemático de Guaraní con una gruta natural asociada, citado en documentación parlamentaria.', {verification: 'public-document', sources: [{name: 'Cámara de Diputados de la Nación · proyecto 288888', url: 'https://rest.hcdn.gob.ar/web/proyectos/288888/adjuntos/61098', checkedAt: CHECKED}], access: 'check-before-visit'}),
  fall('guarani-bielakowicz', 'Salto Bielakowicz', 'Guaraní / Los Helechos', 'Sierras Centrales', 'Salto de la zona centro mencionado en documentación parlamentaria y fuentes turísticas regionales.', {verification: 'public-document', aliases: ['Salto Samambaia'], sources: [{name: 'Cámara de Diputados de la Nación · proyecto 288888', url: 'https://rest.hcdn.gob.ar/web/proyectos/288888/adjuntos/61098', checkedAt: CHECKED}], access: 'private-permission'}),
  fall('guarani-samambaya', 'Salto Samambaya', 'Guaraní / Los Helechos', 'Sierras Centrales', 'Salto de varios niveles, también referido localmente como Bielakowicz en una nota regional.', {aliases: ['Salto Samambaia'], verification: 'regional-reference', sources: [{name: 'Primera Edición', url: 'https://www.primeraedicion.com.ar/nota/100957862/verano-2025-conoce-los-4-mejores-saltos-del-centro-de-misiones-y-como-llegar-a-ellos/', checkedAt: CHECKED}], access: 'private-permission'}),
  fall('los-helechos-maksymiuk', 'Salto Maksymiuk', 'Los Helechos', 'Sierras Centrales', 'Salto citado en una reseña regional; la entrada puede llegar a una propiedad privada y requiere permiso del propietario.', {aliases: ['Salto Maksimiuk'], verification: 'regional-reference', access: 'private-permission', sources: [{name: 'Primera Edición', url: 'https://www.primeraedicion.com.ar/nota/100957862/verano-2025-conoce-los-4-mejores-saltos-del-centro-de-misiones-y-como-llegar-a-ellos/', checkedAt: CHECKED}]}),

  // Áreas protegidas: 47 candidates/catalog entries from the regional reserve inventory.
  park('pn-iguazu', 'Parque Nacional Iguazú', 'national-park', 'Puerto Iguazú', 'Iguazú', 'Parque nacional y Patrimonio Mundial que conserva las Cataratas y selva paranaense.', {access: 'public-confirmed', verification: 'official-conservation', sources: [{name: 'Administración de Parques Nacionales', url: 'https://www.argentina.gob.ar/parquesnacionales/iguazu', checkedAt: CHECKED}]}),
  park('biosfera-yaboti', 'Reserva de Biosfera Yabotí', 'biosphere-reserve', 'El Soberbio / San Pedro', 'Moconá y Alto Uruguay', 'Reserva de biosfera de la UNESCO que conecta selva, ríos y parques provinciales.', {kind: 'biosphere-reserve', verification: 'official-conservation', sources: [{name: 'Ministerio de Ecología de Misiones', url: RESERVES, checkedAt: CHECKED}]}),
  park('pp-urugua-i', 'Parque Provincial Urugua-í', 'provincial-park', 'Comandante Andresito', 'Selva y frontera norte', 'Gran parque de selva del Corredor Verde, junto al sistema del arroyo y embalse Urugua-í.', {kind: 'provincial-park', verification: 'official-conservation', sources: [{name: 'Ministerio de Ecología de Misiones', url: RESERVES, checkedAt: CHECKED}]}),
  park('pp-yacui', 'Parque Provincial Yacuy', 'provincial-park', 'Comandante Andresito', 'Selva y frontera norte', 'Área protegida del norte de Misiones.', {kind: 'provincial-park'}),
  park('pp-peninsula', 'Parque Provincial Puerto Península', 'provincial-park', 'Puerto Iguazú', 'Iguazú', 'Parque provincial del entorno de Puerto Iguazú.', {kind: 'provincial-park'}),
  park('reserva-defensa-peninsula', 'Reserva Natural de la Defensa Puerto Península', 'nature-reserve', 'Puerto Iguazú', 'Iguazú', 'Reserva natural bajo régimen de conservación en el área de Puerto Península.', {kind: 'nature-reserve'}),
  park('pp-esperanza', 'Parque Provincial Esperanza', 'provincial-park', 'Wanda / Puerto Esperanza', 'Iguazú', 'Área protegida del norte provincial.', {kind: 'provincial-park'}),
  park('monumento-isla-palacios', 'Monumento Natural Isla Palacios', 'monument', 'Wanda', 'Iguazú', 'Monumento natural insular del sistema del Paraná.', {kind: 'nature-reserve'}),
  park('paisaje-lago-urugua-i', 'Paisaje Protegido Lago Urugua-í', 'protected-landscape', 'Wanda / Andresito', 'Iguazú', 'Paisaje protegido asociado al lago y a la cuenca Urugua-í.', {kind: 'protected-landscape'}),
  park('reserva-2000-hectareas', 'Reserva de Usos Múltiples 2000 Hectáreas', 'nature-reserve', 'Puerto Iguazú', 'Iguazú', 'Reserva de usos múltiples en el área de Puerto Iguazú.', {kind: 'nature-reserve'}),
  park('municipal-esperanza-lote-c', 'Parque Natural Municipal Esperanza – Lote C', 'municipal-park', 'Puerto Esperanza', 'Iguazú', 'Reserva municipal con ambientes de selva paranaense.', {kind: 'municipal-park'}),
  park('pp-canadon-profundidad', 'Parque Provincial Cañadón de Profundidad', 'provincial-park', 'Profundidad', 'Posadas y alrededores', 'Pequeña reserva natural con infraestructura y oportunidades de avistaje de aves.', {kind: 'provincial-park', verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: TOURISM, checkedAt: CHECKED}]}),
  park('bioparque-alberto-roth', 'Bioparque Natural Alberto Roth', 'municipal-park', 'Posadas', 'Posadas y alrededores', 'Espacio natural y educativo municipal.', {kind: 'municipal-park'}),
  park('parque-ecologico-candelaria', 'Parque Ecológico Candelaria', 'municipal-park', 'Candelaria / Garupá', 'Posadas y alrededores', 'Área ecológica municipal del sur metropolitano.', {kind: 'municipal-park'}),
  park('pp-fachinal', 'Parque Provincial Fachinal', 'provincial-park', 'Fachinal', 'Posadas y alrededores', 'Área protegida provincial al sur de Posadas.', {kind: 'provincial-park'}),
  park('reserva-arroyo-ita', 'Reserva Natural Urbana Arroyo Itá', 'nature-reserve', 'Posadas', 'Posadas y alrededores', 'Reserva urbana ribereña y espacio de naturaleza dentro de Posadas.', {kind: 'nature-reserve'}),
  park('pp-teyu-cuare', 'Parque Provincial Teyú Cuaré', 'provincial-park', 'San Ignacio', 'Ruinas Jesuíticas', 'Parque sobre el Paraná con peñón, miradores y paisajes de valor natural e histórico.', {kind: 'provincial-park'}),
  park('pp-cruce-caballero', 'Parque Provincial Cruce Caballero', 'provincial-park', 'Cruce Caballero / San Pedro', 'Alto Paraná', 'Parque de selva alta con araucarias o pino Paraná.', {kind: 'provincial-park'}),
  park('refugio-timbo-gigante', 'Refugio Privado de Vida Silvestre Timbó Gigante', 'private-reserve', 'Caraguatay', 'Alto Paraná', 'Refugio de vida silvestre privado.', {kind: 'private-reserve', access: 'private-permission'}),
  park('pp-isla-caraguatay', 'Parque Provincial Isla Caraguatay', 'provincial-park', 'Montecarlo', 'Alto Paraná', 'Área protegida insular del río Paraná.', {kind: 'provincial-park'}),
  park('pp-salto-encantado', 'Parque Provincial Salto Encantado del Valle del Cuñá Pirú', 'provincial-park', 'Aristóbulo del Valle / Salto Encantado', 'Sierras Centrales', 'Área protegida de gran tamaño con cascadas, senderos y miradores.', {kind: 'provincial-park', verification: 'official-conservation', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/encantado/', checkedAt: CHECKED}]}),
  park('arboretum-forestal', 'Reserva de Usos Múltiples Arboretum La Forestal', 'nature-reserve', 'Leandro N. Alem', 'Sierras Centrales', 'Reserva y arboretum de la zona de Leandro N. Alem.', {kind: 'nature-reserve'}),
  park('pp-sierra-crovetto', 'Parque Provincial de la Sierra Ing. Agr. Raúl Martínez Crovetto', 'provincial-park', 'Cerro Azul / San José', 'Sierras Centrales', 'Área protegida provincial de la zona centro-sur.', {kind: 'provincial-park'}),
  park('municipal-paraje-indios', 'Parque Natural Municipal Paraje Los Indios', 'municipal-park', 'General Alvear', 'Sierras Centrales', 'Parque natural municipal de la zona de General Alvear.', {kind: 'municipal-park'}),
  park('reserva-valle-cuna-piru', 'Reserva Privada Valle del Arroyo Cuñá Pirú', 'private-reserve', 'Aristóbulo del Valle', 'Sierras Centrales', 'Reserva privada en el valle del Cuñá Pirú.', {kind: 'private-reserve', access: 'private-permission'}),
  park('pp-mocona', 'Parque Provincial Moconá', 'provincial-park', 'El Soberbio', 'Moconá y Alto Uruguay', 'Parque que protege los Saltos del Moconá y su entorno sobre el río Uruguay.', {kind: 'provincial-park', verification: 'official-tourism', access: 'seasonal-or-weather-dependent', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/mocona/', checkedAt: CHECKED}]}),
  park('pp-esmeralda', 'Parque Provincial Esmeralda', 'provincial-park', 'Paraje La Flor / San Pedro', 'Moconá y Alto Uruguay', 'Área núcleo de la Reserva de Biosfera Yabotí.', {kind: 'provincial-park'}),
  park('area-experimental-guarani', 'Área Experimental Guaraní', 'nature-reserve', 'Paraje La Flor', 'Moconá y Alto Uruguay', 'Área natural de investigación y conservación en la zona de Yabotí.', {kind: 'nature-reserve', access: 'private-permission'}),
  park('reserva-papel-misionero', 'Reserva Natural Cultural Papel Misionero', 'private-reserve', 'Paraje La Flor', 'Moconá y Alto Uruguay', 'Reserva natural y cultural del corredor de Yabotí.', {kind: 'private-reserve', access: 'private-permission'}),
  park('pp-guaramboca', 'Parque Provincial Guarambocá', 'provincial-park', 'Paraje La Flor', 'Moconá y Alto Uruguay', 'Área protegida provincial del sistema Yabotí.', {kind: 'provincial-park'}),
  park('reserva-yaguaroundi', 'Reserva Privada Yaguaroundí', 'private-reserve', 'Fracrán', 'Moconá y Alto Uruguay', 'Reserva privada de selva paranaense.', {kind: 'private-reserve', access: 'private-permission'}),
  park('pp-araucaria', 'Parque Provincial de la Araucaria', 'provincial-park', 'San Pedro', 'Selva y frontera norte', 'Parque provincial que protege pinares de araucaria o pino Paraná.', {kind: 'provincial-park'}),
  park('reserva-san-antonio', 'Reserva Natural Estricta San Antonio', 'nature-reserve', 'San Antonio', 'Selva y frontera norte', 'Reserva natural estricta del extremo noreste provincial.', {kind: 'nature-reserve'}),
  park('pp-isla-grande', 'Parque Provincial Grupo de la Isla Grande del Iguazú Superior', 'provincial-park', 'Comandante Andresito', 'Selva y frontera norte', 'Conjunto de islas protegidas del curso superior del Iguazú.', {kind: 'provincial-park'}),
  park('pp-pinalito', 'Parque Provincial Piñalito', 'provincial-park', 'Tobuna / San Pedro', 'Selva y frontera norte', 'Parque provincial de selva paranaense al norte de Misiones.', {kind: 'provincial-park'}),
  park('pp-welcz', 'Parque Provincial Guardaparque Segismundo Welcz', 'provincial-park', 'Comandante Andresito', 'Selva y frontera norte', 'Área protegida provincial del norte de Misiones.', {kind: 'provincial-park'}),
  park('pp-uruzu', 'Parque Provincial Uruzú', 'provincial-park', 'Comandante Andresito', 'Selva y frontera norte', 'Parque provincial del Corredor Verde.', {kind: 'provincial-park'}),
  park('pp-cametti', 'Parque Provincial Ing. Agr. Roberto Cametti', 'provincial-park', 'Comandante Andresito', 'Selva y frontera norte', 'Área protegida provincial del corredor norte.', {kind: 'provincial-park'}),
  park('pp-foerster', 'Parque Provincial Guardaparque Horacio Foerster', 'provincial-park', 'Comandante Andresito', 'Selva y frontera norte', 'Parque provincial de selva paranaense.', {kind: 'provincial-park'}),
  park('reserva-yacutinga', 'Reserva Yacutinga', 'private-reserve', 'Comandante Andresito', 'Selva y frontera norte', 'Reserva privada y área de turismo de naturaleza; requiere consultar disponibilidad y acceso.', {kind: 'private-reserve', access: 'private-permission'}),
  park('monumento-basaldúa', 'Monumento Natural Ing. Florencio de Basaldúa', 'monument', 'Comandante Andresito', 'Selva y frontera norte', 'Monumento natural del norte de Misiones.', {kind: 'nature-reserve'}),
  park('reserva-alto-iguazu', 'Reserva Natural Silvestre Alto Iguazú', 'nature-reserve', 'Comandante Andresito', 'Selva y frontera norte', 'Reserva de ambientes de selva del alto Iguazú.', {kind: 'nature-reserve'}),
  park('reserva-privada-urugua-i', 'Reserva Privada de Vida Silvestre Urugua-í', 'private-reserve', 'Comandante Andresito', 'Selva y frontera norte', 'Reserva privada de selva paranaense.', {kind: 'private-reserve', access: 'private-permission'}),
  park('reserva-arira-i', 'Reserva Privada Arira-í', 'private-reserve', 'Comandante Andresito', 'Selva y frontera norte', 'Reserva privada del norte provincial.', {kind: 'private-reserve', access: 'private-permission'}),

  // Heritage, culture, geology, birding, recreation and productive tourism.
  makePlace('wandas-mines', 'Minas de Piedras Semipreciosas de Wanda', 'geological-site', 'Wanda', 'Iguazú', 'Minas visitables de ágatas, amatistas, topacios, cuarzos y jaspes; el recorrido es por galerías y túneles habilitados.', {activities: ['visiting', 'photography', 'geology', 'family'], access: 'public-confirmed', verification: 'official-tourism'}),
  makePlace('gruta-india', 'Gruta India', 'geological-site', 'Garuhapé', 'Alto Paraná', 'Formación geológica natural y parque municipal con salto, pileta natural y servicios turísticos.', {activities: ['hiking', 'nature', 'geology', 'swimming', 'photography'], verification: 'official-tourism'}),
  makePlace('san-ignacio-mini', 'Reducción Jesuítica de San Ignacio Miní', 'heritage', 'San Ignacio', 'Ruinas Jesuíticas', 'Sitio Patrimonio Mundial; una de las reducciones mejor conservadas y con experiencia nocturna.', {activities: ['heritage', 'history', 'visiting', 'photography'], access: 'public-confirmed', verification: 'official-tourism', sources: [{name: 'Argentina.gob.ar', url: CULTURE, checkedAt: CHECKED}]}),
  makePlace('ruinas-santa-ana', 'Reducción Jesuítica de Santa Ana', 'heritage', 'Santa Ana', 'Sur y Ruta de la Yerba Mate', 'Reducción jesuítico-guaraní incluida en el conjunto Patrimonio Mundial.', {activities: ['heritage', 'history', 'visiting', 'photography'], access: 'public-confirmed', verification: 'official-tourism', sources: [{name: 'Argentina.gob.ar', url: CULTURE, checkedAt: CHECKED}]}),
  makePlace('ruinas-loreto', 'Reducción Jesuítica de Nuestra Señora de Loreto', 'heritage', 'Loreto', 'Sur y Ruta de la Yerba Mate', 'Misión jesuítica vinculada a la historia de la primera imprenta del Río de la Plata.', {activities: ['heritage', 'history', 'visiting', 'photography'], access: 'public-confirmed', verification: 'official-tourism', sources: [{name: 'Argentina.gob.ar', url: CULTURE, checkedAt: CHECKED}]}),
  makePlace('ruinas-santa-maria', 'Reducción Jesuítica de Santa María la Mayor', 'heritage', 'Santa María', 'Sur y Ruta de la Yerba Mate', 'Reducción jesuítica con restos de muros, capillas y caminos, parte del conjunto Patrimonio Mundial.', {activities: ['heritage', 'history', 'visiting', 'photography'], access: 'public-confirmed', verification: 'official-tourism', sources: [{name: 'Argentina.gob.ar', url: CULTURE, checkedAt: CHECKED}]}),
  makePlace('ruinas-corpus', 'Reducción Jesuítica de Corpus Christi', 'heritage', 'Corpus Christi', 'Ruinas Jesuíticas', 'Ruinas de una misión jesuítico-guaraní.', {activities: ['heritage', 'history', 'visiting'], verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Patrimonio', url: HERITAGE_INDEX, checkedAt: CHECKED}]}),
  makePlace('ruinas-martires-japon', 'Reducción Jesuítica de Santos Mártires del Japón', 'heritage', 'Colonia Finlandesa', 'Sierras Centrales', 'Ruinas de una misión jesuítico-guaraní de la zona centro.', {activities: ['heritage', 'history', 'visiting'], verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Patrimonio', url: HERITAGE_INDEX, checkedAt: CHECKED}]}),
  makePlace('parque-cruz-santa-ana', 'Parque Temático de la Cruz', 'thematic-park', 'Santa Ana', 'Posadas y alrededores', 'Complejo temático, mirador y paisaje sobre el cerro Santa Ana.', {activities: ['family', 'viewpoint', 'nature', 'photography'], verification: 'official-tourism', access: 'check-before-visit', sources: [{name: 'Ministerio de Turismo de Misiones', url: PARKS, checkedAt: CHECKED}]}),
  makePlace('hito-tres-fronteras', 'Hito Tres Fronteras', 'viewpoint', 'Puerto Iguazú', 'Iguazú', 'Monumento y mirador donde confluyen los ríos Iguazú y Paraná.', {kind: 'viewpoint', activities: ['viewpoint', 'heritage', 'photography'], verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Patrimonio', url: HERITAGE_INDEX, checkedAt: CHECKED}]}),
  makePlace('museo-inmigrantes-obera', 'Museo de los Inmigrantes', 'museum', 'Oberá', 'Sierras Centrales', 'Museo sobre la historia de las colectividades que formaron Oberá.', {kind: 'museum', activities: ['museum', 'heritage', 'history'], verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Patrimonio', url: HERITAGE_INDEX, checkedAt: CHECKED}]}),
  makePlace('casa-horacio-quiroga', 'Museo Casa de Horacio Quiroga', 'museum', 'San Ignacio', 'Ruinas Jesuíticas', 'Casa-museo del escritor Horacio Quiroga en el entorno de San Ignacio.', {kind: 'museum', activities: ['museum', 'heritage', 'history'], verification: 'regional-reference', sources: [{name: 'Misiones.com.ar · Patrimonio', url: HERITAGE_INDEX, checkedAt: CHECKED}]}),
  makePlace('ruta-aves-misiones', 'Ruta de las Aves de Misiones', 'birding-site', undefined, 'Toda la provincia', 'Red de sitios, prestadores y áreas naturales para observar aves; más de 500 especies registradas en la provincia.', {kind: 'birding-site', activities: ['birdwatching', 'photography', 'nature'], verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/ruta-de-las-aves/', checkedAt: CHECKED}]}),
  makePlace('matepoint-amanda', 'Mate Point Yerba Mate Amanda / La Cachuera', 'mate-experience', 'Apóstoles', 'Sur y Ruta de la Yerba Mate', 'Experiencia de turismo productivo y Museo Histórico Juan Szychowski.', {kind: 'mate-experience', activities: ['agrotourism', 'culture', 'visiting'], verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/mate-points/', checkedAt: CHECKED}]}),
  makePlace('matepoint-andresito', 'Mate Point Yerba Mate Andresito', 'mate-experience', 'Comandante Andresito', 'Selva y frontera norte', 'Visita a la cooperativa yerbatera; requiere reserva previa.', {kind: 'mate-experience', activities: ['agrotourism', 'culture', 'visiting'], access: 'check-before-visit', verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/mate-points/', checkedAt: CHECKED}]}),
  makePlace('matepoint-asdebastos', 'Mate Point Yerba Mate As de Bastos', 'mate-experience', 'Dos de Mayo', 'Sierras Centrales', 'Visita productiva a secadero y establecimiento yerbatero, previa reserva.', {kind: 'mate-experience', activities: ['agrotourism', 'culture', 'visiting'], access: 'check-before-visit', verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/mate-points/', checkedAt: CHECKED}]}),
  makePlace('matepoint-flor-jardin', 'Mate Point Flor de Jardín', 'mate-experience', 'Jardín América', 'Alto Paraná', 'Experiencia productiva de yerba mate en Jardín América.', {kind: 'mate-experience', activities: ['agrotourism', 'culture', 'visiting'], access: 'check-before-visit', verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/mate-points/', checkedAt: CHECKED}]}),
  makePlace('matepoint-grapia', 'Mate Point Grapia Milenaria', 'mate-experience', 'Campo Ramón', 'Sierras Centrales', 'Cooperativa y establecimiento de yerba mate con visitas programadas.', {kind: 'mate-experience', activities: ['agrotourism', 'culture', 'visiting'], access: 'check-before-visit', verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/mate-points/', checkedAt: CHECKED}]}),
  makePlace('matepoint-lapacho', 'Mate Point Lapacho Rosa', 'mate-experience', 'Apóstoles', 'Sur y Ruta de la Yerba Mate', 'Establecimiento yerbatero con visitas con reserva previa.', {kind: 'mate-experience', activities: ['agrotourism', 'culture', 'visiting'], access: 'check-before-visit', verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/mate-points/', checkedAt: CHECKED}]}),
  makePlace('matepoint-pipore', 'Mate Point Yerba Mate Piporé', 'mate-experience', 'Santo Pipó', 'Alto Paraná', 'Establecimiento yerbatero con visitas y patrimonio de inmigrantes pioneros.', {kind: 'mate-experience', activities: ['agrotourism', 'culture', 'visiting'], access: 'check-before-visit', verification: 'official-tourism', sources: [{name: 'Ministerio de Turismo de Misiones', url: 'https://misiones.tur.ar/mate-points/', checkedAt: CHECKED}]}),
];

/** Options ready for selectors; unknown places remain searchable by name. */
export function getCatalogLocalities(): string[] {
  return [...new Set(MISIONES_PLACE_CATALOG.map(place => place.geography.localityName).filter((value): value is string => !!value))].sort((a, b) => a.localeCompare(b, 'es'));
}

export function getCatalogCategories(): PlaceKind[] {
  return [...new Set(MISIONES_PLACE_CATALOG.map(place => place.kind))].sort();
}

export function getCatalogActivities(): string[] {
  return [...new Set(MISIONES_PLACE_CATALOG.flatMap(place => place.activities))].sort();
}

export function withSavedCatalogCoordinates(
  place: CatalogPlace,
  saved?: {
    catalogPlaceId?: string;
    latitude: number;
    longitude: number;
    coordinateAccuracy?: 'site' | 'approximate';
    coordinateSource?: string;
  },
): CatalogPlace {
  if (!saved || saved.catalogPlaceId !== place.id) return place;
  return {
    ...place,
    latitude: saved.latitude,
    longitude: saved.longitude,
    coordinateAccuracy: saved.coordinateAccuracy ?? 'approximate',
    coordinateSource: saved.coordinateSource ?? 'Ubicación guardada en Mis destinos',
  };
}

export function isCatalogPlaceMappable(place: CatalogPlace): boolean {
  return typeof place.latitude === 'number' && Number.isFinite(place.latitude) &&
    typeof place.longitude === 'number' && Number.isFinite(place.longitude) &&
    place.latitude >= -90 && place.latitude <= 90 &&
    place.longitude >= -180 && place.longitude <= 180;
}
