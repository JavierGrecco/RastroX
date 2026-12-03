# Resumen consolidado de mejoras — RastroX / PR #18

**Rama:** `ux/offline-readiness-user-research`  
**PR:** [#18 — UX: preparar salidas offline y documentar brechas de usuarios outdoor](https://github.com/JavierGrecco/RastroX/pull/18)  
**Corte de esta revisión:** 3 de diciembre de 2026

Este documento es el índice único para revisar el alcance reunido en el PR. Los manuales temáticos enlazados conservan el detalle funcional y de uso; este resumen evita que las mejoras queden dispersas entre commits y conversaciones.

## 1. Mapa, conectividad y uso sin conexión

- La conectividad que expone el WebView sigue el estado local `navigator.onLine` y los eventos `online/offline`; no se agregan pings periódicos ni consultas remotas para determinar el estado.
- El fallback de imágenes del mapa permite que el navegador vuelva a solicitar la tesela como imagen cuando falla el `fetch` interceptado.
- El acceso a teselas raster se limita al flujo autorizado de visualización de OpenStreetMap; no se habilitan scraping, prefetch ni descargas regionales desde el servidor estándar de OSM.
- La cartografía visual y los datos de ruteo BRouter se muestran como componentes distintos. La app informa el estado local del motor, perfiles, segmentos y regiones BRouter.
- El Planificador dispone de comprobación de preparación offline del corredor: track guardado, muestras de teselas locales por zoom, voz offline y datos de ruteo. Es una comprobación informativa, no una descarga ni una garantía de cobertura total.
- La interfaz no inventa inventarios de cobertura raster cuando el proveedor/caché no los expone.

**Límite importante:** para ver cartografía sin conexión hace falta importar teselas de un proveedor que permita expresamente almacenarlas. Los datos BRouter pueden permitir el cálculo de rutas outdoor, pero no sustituyen el mapa visual.

Documentación: [MAPAS_OFFLINE](MAPAS_OFFLINE.md), [PAQUETES_MAPAS_OFFLINE](PAQUETES_MAPAS_OFFLINE.md), [BROUTER_RUNTIME](BROUTER_RUNTIME.md), [VALIDACION_MODO_LOCAL](VALIDACION_MODO_LOCAL.md).

## 2. Lugares, catálogo y coordenadas

- El catálogo regional reúne lugares turísticos y de interés de Misiones y separa explorar, catálogo y biblioteca personal.
- Los lugares sin coordenadas pueden resolverse mediante geocodificación con consentimiento y selección explícita del candidato.
- Las coordenadas agregadas por geocodificación se identifican como aproximadas y conservan su procedencia; no se presentan como una verificación GPS del sitio.
- Las coordenadas guardadas se reutilizan en las fichas, tarjetas y mapa.
- Los lugares con ubicación ofrecen acciones directas para centrar el mapa y navegar.
- En resultados cercanos del Planificador se diferencia navegar hacia un lugar de calcular un desvío de viaje que pase por él.

Documentación: [CATALOGO_GEOGRAFICO_Y_DESTINOS](CATALOGO_GEOGRAFICO_Y_DESTINOS.md), [DESTINOS_Y_COORDENADAS](DESTINOS_Y_COORDENADAS.md), [BIBLIOTECA_DESTINOS](BIBLIOTECA_DESTINOS.md).

## 3. Planificación y navegación por perfil

- El planificador distingue Auto, Bicicleta, Caminando y Kayak.
- Para conducción se usan proveedores y perfiles de automóvil; bicicleta y caminata priorizan los perfiles outdoor BRouter cuando existe cobertura local y pueden usar el perfil correspondiente de OpenRouteService cuando se permite el flujo online.
- OSRM público queda reservado al perfil de conducción; no se reutiliza una ruta de auto como ruta peatonal o ciclista.
- Al iniciar el seguimiento de una ruta, el primer fix se valida cerca del inicio del trazado (umbral de 300 m) para evitar incorporarse accidentalmente a mitad del recorrido.
- Las rutas que se envían al servicio Android conservan instrucciones y maniobras convertidas desde ORS/OSRM.
- Los datos offline exponen la fecha de actualización OSM cuando está disponible, porque la antigüedad del paquete puede afectar restricciones y sentidos.

**Límite importante:** una geometría GPX no demuestra que una calle estuviera autorizada en contramano o cerrada solo durante un evento. RastroX no infiere permisos temporales a partir del sentido de un track.

Documentación: [PLANIFICACION_VIAJES_IA](PLANIFICACION_VIAJES_IA.md), [NAVEGACION_GPS_VOZ](NAVEGACION_GPS_VOZ.md), [SEGUIMIENTO_TRACKS_OFFLINE](SEGUIMIENTO_TRACKS_OFFLINE.md).

## 4. GPS en vivo y grabación GPX

- La herramienta GPS puede seguir una navegación sin GPX o funcionar junto a una grabación GPX real; la interfaz distingue ambos estados.
- Cuando hay GPX, Pausar/Reanudar coordina la grabadora y su guía de voz.
- Detener guía apaga solo la navegación y mantiene la grabación GPX activa.
- Finalizar y guardar solicita confirmación, bloquea dobles acciones durante el guardado y muestra el resumen solo si se guardó un recorrido válido.
- El resumen posterior presenta distancia, duración total, tiempo en movimiento estimado y velocidad media estimada, y enlaza al recorrido real devuelto por el guardado.
- El tiempo en movimiento se estima a partir de intervalos GPX; no es una medición de reloj deportivo ni de sensores externos.
- El menú general y el botón de parada del mapa solicitan confirmación antes de finalizar una grabación. Cancelar conserva la sesión.

Documentación: [GPS_EN_VIVO](GPS_EN_VIVO.md), [GRABACION_GPS](GRABACION_GPS.md), [VOZ_TTS_OFFLINE](VOZ_TTS_OFFLINE.md).

## 5. Renovación de la experiencia de uso

- Preferencia de apariencia Claro, Intermedio, Oscuro o Sistema, integrada con las preferencias existentes.
- Mejoras de jerarquía, espacios, superficies, contraste, accesibilidad y áreas táctiles en mapa, panel GPS, menús y hojas de acciones.
- Tarjetas más legibles para lugares y biblioteca de recorridos; acciones principales visibles y acciones secundarias conservadas.
- Estados esqueleto, carga, búsqueda y vacío para Mis recorridos.
- Formularios de lugares y registro de pesca agrupados para reducir densidad sin quitar campos.
- Configuración de proveedores IA y privacidad en tarjetas desplegables; se conservan claves, prioridades y acciones de guardar/borrar.
- Panel GPS adaptable a pantallas compactas, horizontal y movimiento reducido.

Documentación: [REVISION_UX_VISUAL](REVISION_UX_VISUAL.md), [UX_NAVEGACION_Y_ARQUITECTURA](UX_NAVEGACION_Y_ARQUITECTURA.md).

## 6. Integridad y alcance de los datos

- Las mejoras de esta rama mantienen la persistencia y los modelos existentes salvo cuando se documenta explícitamente una ampliación.
- Los recorridos guardados se abren utilizando el propietario y UUID reales devueltos por el servicio, sin construir identificadores por inferencia.
- La fuente y la precisión de coordenadas se conservan para distinguir ubicaciones aproximadas de datos confirmados.
- No se añaden reseñas públicas ni se copian valoraciones externas; las reseñas personales siguen siendo locales.
- No se alteró el formato GPX ni los filtros GPS del motor en las mejoras de presentación/controles descritas aquí.

## 7. Compilación y validación de esta revisión

El workflow **RastroX Android** realiza en una sola ejecución:
1. comprobaciones estáticas y tests Python del repositorio;
2. inicialización de upstream y aplicación de personalizaciones;
3. validación del baseline Android;
4. tests del parser FIT y motor BRouter;
5. tests web Trailence/RastroX;
6. compilación del APK debug;
7. instalación y smoke test en emulador;
8. publicación de un artefacto APK y de la evidencia del emulador.

La ejecución de este workflow sobre el HEAD actual de la rama es necesaria para disponer de un APK que incluya todas las mejoras reunidas aquí. Un APK de un commit anterior no debe presentarse como artefacto de esta revisión.

**Pendientes que requieren teléfono Android real:** precisión y continuidad GPS, voz/TTS offline, pantalla apagada, consumo de batería, comportamiento del fabricante, cartografía raster local realmente instalada, geocodificación de destinos y confirmación/cancelación al detener una grabación.

## 8. Pendientes conocidos que no se deben dar por resueltos

- Backup/restauración portable de la biblioteca completa.
- Exportación FIT sin pérdida de todas las métricas preservadas.
- Cobertura raster offline universal o inventario completo de teselas por región.
- Conservación exacta de la ruta previa al recuperar un renderer WebView (la prueba actual verifica recreación y retorno al hub, no la URL anterior).
- Validación en campo de GPS, voz, batería y permisos en dispositivos físicos.

---

**Regla de comunicación:** distinguir siempre entre pruebas automatizadas, smoke de emulador y validación física. Una compilación exitosa no certifica por sí sola la precisión GPS, la cobertura cartográfica offline ni el comportamiento de voz/batería en todos los teléfonos.
