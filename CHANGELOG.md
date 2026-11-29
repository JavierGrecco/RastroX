# Historial de cambios

## 0.3.0 (en desarrollo)

- Proyecto Android offline-first con biblioteca local de recorridos y destinos.
- Importación GPX segura, conservación del archivo original y de los segmentos separados.
- Integración de Mapsforge para mapas vectoriales offline.
- Visualizador con tracks y waypoints GPX sobre mapas locales.
- Posición GPS en primer plano desde GPS_PROVIDER, marcador y círculo de precisión.
- Seguimiento inicial sobre GPX con detección de posible desvío mediante confirmación de varias posiciones y margen de reingreso.
- Guardado local de ubicaciones manuales, coordenadas compartidas por Android Share / geo: y posición GPS actual desde el visor.
- Respaldo ZIP y restauración de recorridos y destinos mediante el selector de documentos Android.
- Servicio GPS foreground para grabar GPX con pantalla apagada, pausa/reanudación y notificación persistente.
- GitHub Actions ejecuta pruebas, compilación Android y publica el APK debug cuando finaliza correctamente.
