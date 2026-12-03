# Navegación GPS en vivo y voz (español latinoamericano)

## Alcance de la integración

RastroX utiliza un servicio Android en primer plano para mantener GPS y guía hablada cuando el usuario cambia de pantalla o apaga el display. La geometría, el progreso y las indicaciones se procesan localmente; seguir una ruta ya cargada no realiza llamadas de red.

Puntos de entrada conectados:

- **Actividades GPS:** el inicio de una grabación inicia el acompañamiento por voz. Una actividad libre anuncia el inicio y los hitos de distancia; si se sigue un track, utiliza su geometría para avisos de giro y desvío.
- **Mis recorridos:** la ficha de una traza importada o guardada permite iniciar Navegar con GPS y voz sin crear una grabación nueva. Se aceptan recorridos con geometría válida importados desde GPX, TCX o FIT.
- **Planificador de viajes:** la ruta principal o el desvío elegido puede iniciarse como navegación en vivo.
- **Mis lugares y catálogo geolocalizado:** se puede pedir una ruta desde la posición GPS al destino mediante BRouter local, si hay segmentos `.rd5` que cubran el trayecto y un perfil compatible.
- **Herramientas de mapa:** el control común **Navegación GPS** permite pausar, reanudar, repetir la indicación, abrir ajustes de voz o finalizar la sesión.

## Voz y selección de idioma

El idioma de guía está fijado en `es-419`. La síntesis de voz admite dos fuentes:

1. **Voces offline de RastroX:** modelos Piper/VITS ejecutados localmente mediante sherpa-onnx. Se descargan desde Ajustes → Voz de navegación, se verifican y quedan en el almacenamiento privado de la aplicación. Daniela (Argentina) es la opción recomendada para la primera prueba; Ald (México) ofrece una alternativa.
2. **Voces del motor TTS de Android:** el catálogo las enumera e indica si requieren red. Para la navegación offline solo se consideran aptas las voces que sean español latinoamericano y no requieran conexión. Las voces online pueden servir para previsualización con Internet, pero no cuentan como voz disponible en modo avión.

Los modelos de voz no se incorporan al APK; requieren una descarga inicial con conexión. Una vez instalados, el motor RastroX puede sintetizar en modo avión. Revisá **Ajustes → Voz de navegación**, seleccioná una voz instalada y ejecutá la muestra antes de salir. La guía completa está en `docs/VOZ_TTS_OFFLINE.md`.

Si no hay una voz offline válida, el GPS y el cálculo de progreso siguen activos pero la aplicación informa que falta voz. No se debe asumir que el teléfono dispone de una voz compatible por tener configurado el locale `es-419`.

## Características de guía

- Ubicación GPS en segundo plano mediante servicio Android en primer plano y notificación persistente.
- Seguimiento de segmentos independientes; no conecta pausas ni gaps entre segmentos GPX.
- Progreso, distancia restante aproximada y separación lateral respecto de la traza.
- Detección de desvío con histéresis: entrada tras tres posiciones por fuera de 45 m y regreso tras dos posiciones dentro de 25 m.
- Aviso anticipado de giro alrededor de 250 m y aviso cercano alrededor de 45 m, según la geometría disponible.
- Aviso de llegada al aproximarse a unos 22 m del final.
- En actividad libre, avisos de distancia cada kilómetro.
- Pausar, reanudar, repetir la última indicación y finalizar desde el control común del mapa.
- El servicio conserva el progreso aceptado y limita saltos GPS inverosímiles antes de avanzar o anunciar un giro.

## Qué funciona sin Internet

Seguir un GPX/TCX/FIT o una ruta previamente calculada no necesita red: Android entrega la posición GNSS y el servicio calcula progreso y alertas localmente. Navegar a un destino guardado también puede ser offline si BRouter, un perfil y los segmentos regionales `.rd5` cubren el origen, el destino y el trayecto.

El repositorio incluye un paquete de ruteo BRouter para Misiones y frontera de Brasil en `data/offline/brouter/rastrox-brouter-misiones.zip`. Se importa desde **Mapas sin conexión → Importar datos de ruteo outdoor**. Sus límites son west=-57.5, south=-28.5, east=-53.5, north=-25.5; la cobertura es parcial, no cubre toda Misiones.

La cartografía visual es independiente. El repositorio no incluye actualmente un paquete raster XYZ/TMS listo para instalar; para ver el fondo del mapa sin conexión hace falta importar uno legítimamente obtenido. La ausencia de teselas no impide probar la síntesis de voz y el cálculo GPS sobre una ruta cargada, pero limita la experiencia visual offline.

La búsqueda inicial de lugares, geocodificación, cálculo de rutas con proveedores online y descarga de mapas pueden requerir conexión. BRouter calcula sin red cuando sus datos están instalados.

## Límites y validación de campo

Los giros se infieren de los metadatos estructurados de BRouter cuando están disponibles y, en su defecto, de cambios de rumbo en la geometría. No se dispone todavía de nombres de calles, carriles ni semáforos. La alerta base de desvío indica volver a la traza; por separado, durante una navegación de ruta activa se puede habilitar el **recálculo online opcional por calles**. La persona elige perfil a pie, bicicleta o conducción y acepta explícitamente compartir la posición puntual y el destino con OpenStreetMap/Overpass y OpenRouteService (ORS). Requiere Internet y una clave ORS configurada. El intento automático exige un fix GPS reciente (menos de 45 s) y preciso (hasta 15 m), confirma que la vía mapeada más cercana sea pública y compatible a no más de 15 m, y valida todos los waytypes de la alternativa ORS. Se rechazan caminos, tracks, footways, escalones, ferris, vías privadas y tipos desconocidos; para bicicleta también se admiten ciclovías. Si falla una consulta o un filtro, se conserva la ruta original. Mientras está habilitada también existe la acción manual **Recalcular ahora por calles**. No se aplica a una actividad GPS libre ni reemplaza BRouter offline. La validación física con GPS real sigue pendiente.

Los perfiles BRouter integrados son trekking, fastbike, gravel y MTB; no equivalen a un perfil de navegación automotriz. No presentar RastroX como navegador para automóvil.

Android exige permiso de ubicación precisa y muestra una notificación persistente para el servicio GPS. La duración depende del receptor, permisos, volumen, salida de audio, configuración de batería y fabricante. Las pruebas unitarias validan geometría y filtrado de posiciones, pero las pruebas físicas de GPS, voces, pantalla apagada, batería y modo avión deben completarse en los teléfonos objetivo antes de considerar validada la experiencia de campo.

El trazado importado no garantiza que un camino siga abierto, sea transitable o seguro. Respetá señalización, cierres, accesos privados y condiciones del terreno.


## Jerarquía del panel GPS en vivo

El panel global ahora prioriza la última indicación de giro sobre el resumen de progreso del recorrido. Los mensajes contextuales de desvío, llegada, espera del punto inicial, baja precisión o GPS desactivado se muestran como alertas separadas, sin cambiar sus umbrales de detección.

La franja de estado distingue la pausa del seguimiento y muestra la precisión del último fix aceptado cuando Android la informa. Las métricas visibles usan las unidades propias de cada actividad: ritmo min/km para caminata, km/h para bicicleta/conducción y nudos para kayak; distancia recorrida y tiempo en movimiento provienen del servicio local.

El panel no interpreta la mera disponibilidad de la voz como prueba de que el audio sea audible: el sonido, la recepción GPS en movimiento, la pantalla apagada y el comportamiento de batería siguen necesitando validación física en el teléfono.


En estados de desvío o llegada, la indicación hablada más reciente se conserva como mensaje principal y el resumen de distancia/estado se muestra por separado. La tarjeta adapta su altura en horizontal de poca altura sin heredar el límite más restrictivo de la disposición vertical, y las transiciones respetan la preferencia del sistema por movimiento reducido.
