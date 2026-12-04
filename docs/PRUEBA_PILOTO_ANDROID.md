# Guía de prueba piloto Android — RastroX

**Objetivo:** realizar una prueba de campo representativa de GPS, navegación hablada, modo avión, reanudación en segundo plano y ruteo local.  
**Estado:** preparada para ejecución en dispositivo físico. La CI valida el build y las pruebas automatizadas; todavía no sustituye la escucha ni la prueba GPS en campo.

## Material necesario

- APK `RastroX-debug` de la última ejecución verde de **RastroX Android**. Como referencia comprobada, el run [#591 (3/12/2026)](https://github.com/JavierGrecco/RastroX/actions/runs/47229046867) publicó el [APK de prueba](https://github.com/JavierGrecco/RastroX/actions/runs/47229046867/artifacts/15785092755), construido desde `47253f3ae0744ac0746bc037cfdc04930460e40b`. Para una prueba posterior, elegí el artefacto de la ejecución más reciente que corresponda al commit que vas a validar.
- Teléfono Android con GPS y altavoz o salida Bluetooth disponible.
- Conexión Wi-Fi para la primera instalación y descarga de una voz.
- El paquete BRouter versionado: [rastrox-brouter-misiones.zip](https://github.com/JavierGrecco/RastroX/raw/refs/heads/main/data/offline/brouter/rastrox-brouter-misiones.zip).
- Un track GPX/TCX/FIT real y seguro, o una ruta local que pueda calcular BRouter. Elegir un trayecto corto, conocido y con al menos dos giros claros.

## 1. Instalación y preparación

1. Instalar el APK de la ejecución indicada. Para una primera prueba controlada, conviene comenzar con una instalación limpia y anotar que se perderán los datos locales de una versión anterior.
2. Abrir la aplicación y permitir ubicación precisa. Activar la ubicación del teléfono y aceptar la notificación persistente cuando se inicie navegación.
3. Con Wi-Fi, entrar en **Ajustes → Voz de navegación**.
4. Descargar **Daniela**, seleccionarla y ejecutar **Probar voz**. Confirmar audio audible, sin cortes y con velocidad comprensible. Si se prefiere comparar, instalar también **Ald**.
5. Registrar la voz elegida y su estado como instalada. No usar una voz Android marcada como “requiere conexión” como voz de aceptación offline.
6. Importar el ZIP BRouter desde **Mapas sin conexión → Importar datos de ruteo outdoor**. Esperar la confirmación y elegir un perfil compatible, por ejemplo trekking o gravel, acorde al recorrido.
7. Comprobar que el inicio, destino y trayecto entero queden dentro de la cobertura regional: west=-57.5, south=-28.5, east=-53.5, north=-25.5. El paquete es parcial y no representa toda la provincia.

## 2. Prueba de voz offline antes de salir

1. Activar modo avión. Verificar manualmente que **Ubicación** siga habilitada; algunos teléfonos cambian ese ajuste al activar modo avión.
2. Mantener seleccionado Daniela y repetir **Probar voz**.
3. Confirmar que el audio se genere sin Wi-Fi ni datos móviles. Si no se escucha, registrar el error exacto, la voz seleccionada, el volumen y si había Bluetooth conectado.
4. Desactivar modo avión solo para descargar o actualizar recursos; la navegación de la ruta ya cargada debe poder probarse sin red.

**Criterio de aceptación:** la muestra se escucha con modo avión activo y la voz RastroX figura como instalada y seleccionada.

## 3. Prueba de navegación giro a giro

Realizarla al aire libre, en un trayecto seguro y conocido; no manipular el teléfono mientras se camina o conduce.

1. Importar/abrir el track elegido o calcular una ruta BRouter dentro de la cobertura instalada.
2. Iniciar **Navegar con GPS y voz** con modo avión activo.
3. Confirmar anuncio de inicio y recepción de posiciones GPS. Esperar señal estable antes de evaluar los avisos.
4. Acercarse a un giro claro. La lógica intenta anticiparlo aproximadamente a 250 m y repetir la instrucción cerca de 45 m, sujetos a la geometría y precisión GPS.
5. Probar **Pausar**, **Reanudar** y **Repetir indicación** desde el control común de Navegación GPS.
6. Con la sesión activa, bloquear la pantalla durante un tramo corto y confirmar continuidad de GPS y voz mediante la notificación persistente.
7. Hacer un desvío breve y seguro, sin salir de una zona transitable: verificar el aviso tras varias posiciones fuera de ruta y el aviso de regreso al volver a la traza.
8. Finalizar la sesión y confirmar que se detengan la notificación y el audio.

Los límites actuales del seguimiento base son aproximados: desvío de entrada por encima de 45 m durante tres fixes, reingreso dentro de 25 m durante dos fixes y llegada en torno a 22 m. El recálculo por calles es una función separada, online y opcional: se habilita expresamente durante una navegación de ruta, requiere elegir un perfil y tener configurada una clave de OpenRouteService. La recalculación automática tras un desvío requiere una posición GPS reciente (menos de 45 s) y precisa (hasta 15 m), además de verificar que el origen corresponda a una calle pública compatible; también existe la acción manual “Recalcular ahora por calles” cuando la opción está habilitada. No aplica a actividad GPS libre ni sustituye el ruteo outdoor BRouter. No se recalcula sobre senderos, tracks, footways, steps, ferries, vías privadas ni tipos desconocidos; si la verificación o el servicio externo falla, se conserva el recorrido original. La validación física de esta función sigue pendiente. No genera instrucciones de carriles, semáforos ni nombres de calles.

## 4. Prueba de actividad libre

Iniciar una actividad sin ruta, caminar o pedalear un tramo seguro y confirmar anuncio de inicio y el hito de distancia al completar 1 km. Pausar y reanudar una vez. Esta modalidad no puede anunciar giros hacia un destino porque no tiene una ruta objetivo.

## 4 bis. Revisión de calidad, temas y usabilidad

Antes de cerrar el piloto GPS, dedicar una pasada separada a la interfaz:

1. En Ajustes, elegir **Claro**, **Intermedio**, **Oscuro** y **Sistema**. Reiniciar la app y comprobar que cada preferencia persiste.
2. En **Sistema**, cambiar el tema del teléfono con RastroX abierto y comprobar que la interfaz acompaña el cambio; volver a Claro/Oscuro y confirmar que ya no sigue al sistema.
3. Repetir esta comprobación en inicio, menú principal, preferencias, mapas, fichas, diálogos, avisos GPS y panel de navegación.
4. Desde el menú principal abrir **Mis lugares**, **Viajes**, **Mis colecciones** y **Ajustes RastroX**. Volver con gesto/botón atrás y abrirlos también con Enter/Espacio si hay teclado.
5. Grabar una actividad y navegar con el panel GPS visible. Comprobar que las cuatro acciones se pueden tocar sin precisión excesiva y que no quedan bajo la barra del sistema, teclado ni controles del mapa.
6. Repetir con fuente del sistema ampliada, zoom de pantalla, TalkBack/lector de pantalla y orientación horizontal. Usar Accessibility Scanner para revisar nombres accesibles, focos y controles pequeños.
7. Recibir una notificación o llamada, ir a Recientes y regresar. Confirmar que se conserva la pantalla, la actividad y el panel de navegación sin botones duplicados ni estados perdidos.
8. Repetir el recorrido principal en una pantalla compacta (aprox. 360 dp de ancho lógico) y otra de mayor tamaño, si están disponibles.

**Criterio de aceptación visual:** ningún texto o botón cortado; diálogos y tarjetas legibles; foco visible; menú y acciones operables; tema coherente en alertas y estados; panel GPS sin tapar información ni navegación del sistema. Registrar capturas cuando aparezca una discrepancia.

## 5. Cartografía offline: limitación conocida

El ZIP BRouter contiene datos de ruteo, no teselas de mapa. El repositorio no trae todavía un paquete raster XYZ/TMS de Misiones. Por eso se puede comprobar el cálculo BRouter y la guía GPS sobre una geometría cargada, pero para una prueba visual completamente offline hay que importar por separado un paquete de teselas obtenido legítimamente y con su atribución. No asumir que el fondo cartográfico estará disponible al activar modo avión.

## 6. Registro de resultados

Completar una ficha por teléfono:

| Dato | Resultado |
|---|---|
| Modelo de teléfono / Android | |
| Versión APK / commit | |
| ABI del dispositivo | |
| Voz y licencia | |
| Tamaño descargado / instalación completada | |
| Muestra de voz en modo avión | |
| GPS al aire libre / precisión observada | |
| Giros anticipados y cercanos | |
| Desvío / reingreso | |
| Pausa / reanudación / repetición | |
| Pantalla apagada | |
| Actividad libre / hito 1 km | |
| BRouter offline / perfil y región | |
| Cartografía raster offline instalada | |
| Tema probado (Claro/Intermedio/Oscuro/Sistema) | |
| Accesibilidad (fuente grande, TalkBack, Scanner) | |
| Menú/accesos y navegación atrás | |
| Orientación horizontal / tamaño de pantalla | |
| Interrupción / reanudación / Recientes | |
| Cortes, latencia, pronunciaciones incorrectas | |

## Criterio de salida

La prueba se considera representativa cuando, como mínimo, se completan en un teléfono real: instalación, voz descargada y seleccionada, muestra audible con modo avión, recorrido con dos giros, pausa/reanudación, repetición, pantalla apagada durante un tramo y cierre limpio de la sesión. La disponibilidad de teselas offline debe registrarse como una condición separada.

Una CI verde demuestra que el código compila y pasan las pruebas automatizadas; no demuestra por sí sola recepción GPS, calidad de audio, pronunciación natural, autonomía ni comportamiento de cada fabricante.
