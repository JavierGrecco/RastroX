# Evaluación de calidad y salida a prueba — RastroX

**Fecha de auditoría:** 3 de diciembre de 2026  
**Alcance:** APK Android de piloto controlado; no equivale a una certificación ni a una publicación en Google Play.

## 1. Referencias de industria utilizadas

La revisión toma como base documentación oficial y estándares de referencia:

- **Android Core App Quality:** navegación atrás/gestos, conservación del estado, interrupciones, reanudación, rotación, rendimiento, legibilidad, temas y calidad visual.  
  https://developer.android.com/docs/quality-guidelines/core-app-quality
- **Google Play — nivel de API:** desde el 31 de agosto de 2026, las apps nuevas y actualizaciones deben apuntar a Android 16 / API 36 o superior.  
  https://support.google.com/googleplay/android-developer/answer/11926878
- **Android — servicios en primer plano:** el caso de ubicación requiere el tipo `location`, permiso `FOREGROUND_SERVICE_LOCATION` y permiso de ubicación concedido antes de iniciar el servicio.  
  https://developer.android.com/about/versions/14/changes/fgs-types-required
- **Google Play — ubicación:** preferir alcance mínimo; una acción explícita del usuario puede continuar mediante un servicio en primer plano, con notificación y finalización al terminar la acción.  
  https://support.google.com/googleplay/android-developer/answer/9799150
- **Google Play — instalación de paquetes:** `REQUEST_INSTALL_PACKAGES` está restringido a apps cuya función principal sea gestionar o instalar paquetes; no debe emplearse para actualizar la propia app.  
  https://support.google.com/googleplay/android-developer/answer/16558241
- **Android WebView:** depuración habilitada en producción permite inspeccionar y modificar el contenido; Android recomienda no habilitarla en builds de producción.  
  https://developer.android.com/reference/android/webkit/WebView
- **Android Auto Backup:** el backup está habilitado por defecto; `allowBackup=false` lo desactiva para apps que manejan información sensible, aunque el comportamiento de transferencia dispositivo a dispositivo puede variar por fabricante.  
  https://developer.android.com/identity/data/autobackup
- **Android Accessibility:** objetivos táctiles de al menos 48 × 48 dp y comprobaciones mediante Accessibility Scanner y Espresso.  
  https://developer.android.com/guide/topics/ui/accessibility/apps
  https://developer.android.com/guide/topics/ui/accessibility/views/testing-views
- **W3C WCAG 2.2:** contraste, foco visible, tamaño/espaciado de objetivos y operación sin depender solo de arrastrar.  
  https://www.w3.org/TR/WCAG22/
- **OWASP MASVS / MASTG:** almacenamiento, criptografía, autenticación, red, plataforma, código, resistencia y privacidad; el estándar recomienda evaluar de manera basada en riesgo, no declarar seguridad por pasar solo una herramienta.  
  https://mas.owasp.org/MASVS/03-Using_the_MASVS/
  https://mas.owasp.org/
- **Google Play Pre-launch report:** análisis en dispositivos de laboratorio para compatibilidad, estabilidad, accesibilidad, seguridad y privacidad.  
  https://play.google.com/business/pre-launchreports/

## 2. Resultado de la auditoría del proyecto

| Área | Hallazgo / decisión | Estado |
|---|---|---|
| Nivel Android | El upstream fijado declara compile SDK 36 y target SDK 36. Cumple el mínimo de Google Play vigente al 1/12/2026. | Implementado; verificación automática añadida |
| Temas | Claro, Intermedio, Oscuro y Sistema. Sistema reacciona a cambios del dispositivo. | Implementado |
| Contraste | Pruebas sRGB de tokens y colores semánticos: mínimo 6,45:1 Claro; 5,14:1 Intermedio; 5,95:1 Oscuro. | Prueba automática |
| Navegación GPS | Panel y avisos usan tokens del tema activo, con progreso/estado accesibles y acciones grandes. El recálculo por calles es independiente, opt-in y online: requiere consentimiento, perfil, clave ORS y GPS preciso/reciente; Overpass confirma la vía pública más cercana (máx. 15 m) y ORS debe devolver solo waytypes permitidos. Si un control falla, conserva la ruta original. | Implementado; prueba física del recálculo pendiente |
| Objetivos táctiles | Filas del menú y botones del panel GPS elevadas a 48 px CSS como base; confirmar tamaño físico/DP en dispositivo. | Implementado; inspección física pendiente |
| Accesos directos | Mis lugares, Viajes, Mis colecciones y Ajustes RastroX en el menú principal; activación por toque, Enter y Espacio; traducciones disponibles. | Implementado |
| Identidad | Nombre visible, menú, manifest/PWA y home coherentes con RastroX. | Implementado |
| Red | HTTP cleartext denegado globalmente. `INTERNET` queda limitado a los puentes nativos dedicados: `RastroxTrip` para planificación iniciada por el usuario y, solo si se habilita expresamente durante una navegación de ruta, recálculo online por calles; `RastroXTtsPlugin` para descarga bajo demanda de voces verificadas. Las solicitudes genéricas del WebView siguen bloqueadas. | Implementado; validación de manifiesto |
| Ubicación | El seguimiento se inicia por acción visible del usuario y continúa como FGS con notificación. Se elimina `ACCESS_BACKGROUND_LOCATION` para no pedir ubicación permanente innecesaria. Se conserva `FOREGROUND_SERVICE_LOCATION` y ubicación precisa/aproximada. | Implementado; prueba de pantalla bloqueada pendiente |
| Superficie de ataque | Servicio de geolocalización no exportado; depuración WebView solo en builds DEBUG; se elimina `REQUEST_INSTALL_PACKAGES`, ajeno a la función principal y restringido en Google Play. | Implementado; validación automática |
| Datos locales | `allowBackup=false` para no incluir recorridos/posiciones locales en Auto Backup de Android. | Implementado con una contrapartida descrita abajo |
| Build | CI compila FIT Parser, BRouter, suite web y APK Android debug; `aapt` audita el APK y el smoke Android comprueba arranque, recuperación del WebView, fallback de teselas y capturas. | Última validación de código disponible: [RastroX Android #591](https://github.com/JavierGrecco/RastroX/actions/runs/47229046867), 3/12/2026, commit `47253f3ae0744ac0746bc037cfdc04930460e40b`: suite Trailence/RastroX 119/119; FIT Parser (codegen, type-check y tests) y BRouter correctos; baseline Android, compilación e instalación APK debug correctas; emulador Android 15/API 35, recuperación del renderer, 3 acciones del hub y fallback 4/4 (8 fallos de `fetch()` inducidos y 8 respuestas directas de imagen). El fallback usa PNG sintéticas: no prueba OSM real ni cartografía offline. GPS, voz, batería y continuidad en segundo plano siguen pendientes de campo |
| Firma | El artefacto de CI es debug, apto para prueba controlada por instalación directa. No es una release firmada con la clave definitiva. | Fuera del alcance del APK de piloto |
| Privacidad en la app | Aviso específico de piloto en español e inglés; los otros idiomas muestran explícitamente el aviso inglés. El contenido refleja almacenamiento local, GPS, planificación opt-in, descarga de voz y mapas solo desde caché local. | Implementado; responsable/contacto legal aún por confirmar |
| Seguridad móvil | Se cubren controles básicos de manifiesto, red y plataforma. No se ha realizado todavía un assessment completo MASVS/MASTG ni pentest. | Pendiente antes de distribución pública |

### Decisiones que conviene conocer

**Ubicación en segundo plano.** El GPS no debe arrancar silenciosamente. Se inicia desde Actividad/Navegación mientras RastroX está visible y autorizado, y continúa al apagar la pantalla mediante un servicio en primer plano con notificación persistente. Para este flujo no se necesita solicitar `ACCESS_BACKGROUND_LOCATION`; sí se necesita comprobar en el dispositivo que el fabricante no mate el servicio y que la ubicación siga llegando. Si más adelante se agrega seguimiento pasivo, activación desde widgets/notificaciones o geocercas, habrá que revaluar permisos y políticas.

**Backup local.** Se desactiva el backup automático de Android para proteger tracks y lugares locales. Consecuencia: al borrar datos, desinstalar o cambiar de teléfono, Android no debe considerarse un mecanismo de recuperación de RastroX. Antes de reinstalar, el usuario debe exportar sus recorridos importantes. El comportamiento de transferencia dispositivo a dispositivo puede variar según fabricante, por lo que no se presenta `allowBackup=false` como garantía criptográfica absoluta.

**Aviso de privacidad.** El piloto muestra un aviso local en español e inglés sobre almacenamiento local, GPS, operaciones online opt-in, descargas de voz y transferencias a proveedores externos. No se presenta como política legal final: la persona o entidad responsable, domicilio/canal de contacto, bases jurídicas y plazos deben confirmarse antes de distribución pública.

**Instalación de paquetes.** RastroX no es un administrador de APKs. El permiso restringido `REQUEST_INSTALL_PACKAGES` no es necesario para el APK de piloto; el flavor Android utilizado emplea el stub de actualizador. Si se crea una distribución fuera de tienda en el futuro, las actualizaciones deberán diseñarse respetando consentimiento del sistema y la política de distribución elegida, no reintroduciendo este permiso sin evaluación.

## 3. Verificaciones automatizadas agregadas

`scripts/validate_android_launch_baseline.py` inspecciona el manifiesto efectivo del upstream ya personalizado. Comprueba:
- compile/target SDK 36 o superior;
- permisos necesarios y ausencia de `ACCESS_BACKGROUND_LOCATION` y `REQUEST_INSTALL_PACKAGES`;
- FGS de ubicación con tipo `location`, no exportado;
- FileProvider no exportado;
- cleartext HTTP denegado por configuración base;
- WebView debugging atado a `BuildConfig.DEBUG`;
- backup local desactivado;
- filas del menú y panel de GPS de al menos 48 px CSS.

El build inspecciona además el APK final con `aapt`: presencia de `INTERNET` para las operaciones nativas opt-in, ausencia de los dos permisos retirados, `targetSdkVersion 36`, package id esperado `org.rastrox.app` y etiqueta `RastroX`. El manifiesto personalizado comprueba que el servicio GPS y el receiver no se exporten; WebView debugging se habilita solo si el paquete instalado está marcado como debuggable.

Estas comprobaciones validan el manifiesto y los colores declarados, no cada estado real de cada pantalla ni cada biblioteca de terceros.

## 4. Prueba de aceptación en el primer Android

No declarar el piloto aceptado hasta completar este recorrido y registrar el resultado:

1. Instalar desde cero y anotar marca/modelo, Android/API, resolución lógica, idioma, tamaño de fuente y hash del APK.
2. Primer inicio, permisos y estados de rechazo: ubicación precisa, aproximada, notificaciones y servicios de ubicación apagados/encendidos.
3. Verificar que no se solicite “permitir siempre” para iniciar una actividad normal. Iniciar actividad con la app visible y comprobar la notificación de seguimiento.
4. Bloquear pantalla, alternar a otra app, recibir una llamada/notificación, volver desde Recientes y confirmar continuidad/reanudación sin pérdida.
5. Probar GPS en exterior, interior, ahorro de batería y fabricante con gestión agresiva de procesos; registrar precisión, frecuencia de posiciones, consumo y temperatura.
6. Probar pausa, reanudación, guardado, descarte y reapertura del track después de cerrar y abrir la app.
7. Importar y exportar GPX, TCX, KML/KMZ y FIT representativos; revisar métricas, vueltas, fotos y waypoints.
8. Crear, editar, eliminar y volver a abrir lugares, viajes y colecciones; cerrar forzosamente y comprobar persistencia.
9. Instalar voz con Wi-Fi, probar muestra y navegación, activar modo avión y comprobar síntesis offline; probar audio por altavoz y Bluetooth, interrupción por llamada y botón detener.
10. Cambiar entre Claro, Intermedio, Oscuro y Sistema; cambiar también el tema del dispositivo mientras Sistema está activo. Revisar alertas, diálogos, listas, mapa y panel GPS.
11. Recorrer el menú con toque, TalkBack, teclado externo (Enter/Espacio), tamaño de fuente ampliado y ampliación del sistema. Usar Accessibility Scanner.
12. Repetir en orientación vertical/horizontal y en ventana compacta. Comprobar que no haya texto cortado, superposiciones, botones ocultos, scroll atrapado ni controles menores de 48 dp.
13. Probar sin red y con red intermitente; confirmar que no aparezca sincronización remota ni descarga de teselas automática. Comprobar consentimiento explícito antes de la planificación online.
14. Verificar consumo de batería durante 30–60 minutos de grabación/navegación y que detener la sesión retire notificación, GPS y audio.
15. Exportar los datos de prueba antes de desinstalar; comprobar que el comportamiento de backup desactivado es el esperado.

**Criterio de aceptación del piloto:** cero cierres/ANR en los recorridos principales; inicio, actividad GPS, guardado, importación, voz offline y reanudación de pantalla bloqueada funcionales; sin pérdida de datos durante uso normal; ningún problema visual bloqueante en los cuatro temas; permisos y notificaciones entendibles para el usuario. Los problemas no bloqueantes se registran con pasos, dispositivo, captura, severidad y versión.

## 5. Lo que falta antes de una publicación general

- Prueba física del piloto y repetición en un segundo tamaño/fabricante.
- Accessibility Scanner + TalkBack; test de ampliación y orientación.
- Revisión de estados vacíos, error, carga, permisos denegados y límites del mapa/teselas.
- Análisis de dependencias de npm/Gradle y seguimiento de CVEs; la CI actual prioriza reproducibilidad y pruebas, pero no equivale a un escaneo SCA completo.
- Revisión OWASP MASVS/MASTG proporcionada al riesgo (almacenamiento de tracks/fotos, red de plugins, WebView, deep links, FileProvider y actualizaciones).
- Métricas de crash/ANR y rendimiento en el piloto; investigar cualquier ANR, crash reproducible o pérdida de datos.
- Build de release con clave de firma de distribución, versionCode/versionName formal, comprobación de firma y generación de Android App Bundle si se elige Google Play.
- Política de privacidad, ficha de tienda, formulario Data safety, declaraciones de permisos y revisión de políticas de Play.
- Publicar primero en testing interno/cerrado y revisar el Pre-launch report antes de producción.

No se declara conformidad total con Google Play, WCAG ni OWASP mediante este documento. Se usa la guía oficial como lista de controles y se separa lo demostrado por CI de lo que requiere prueba física, revisión de políticas o auditoría especializada.
