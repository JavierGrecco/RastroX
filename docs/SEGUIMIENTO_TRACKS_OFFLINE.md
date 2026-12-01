# Seguimiento y navegación de tracks offline

El runtime Android de RastroX incorpora un servicio de navegación GPS en primer plano y un motor geométrico local. La implementación compartida se documenta en [NAVEGACION_GPS_VOZ.md](NAVEGACION_GPS_VOZ.md).

## Seguimiento de rutas

- Proyecta cada posición GPS sobre el tramo más cercano de la geometría importada.
- Calcula distancia lateral al track, progreso y distancia restante aproximada.
- Mantiene segmentos independientes; no conecta gaps ni pausas GPX.
- Aplica histéresis para avisos de desvío: entrar después de varias posiciones a más de 45 m y considerar el regreso dentro de 25 m.
- Genera avisos de giro geométricos y llegada; no proporciona todavía nombres de calles, carriles o semántica vial.
- Ejecuta las comparaciones localmente, sin red, para rutas y archivos previamente descargados.

## Actividades GPS

Una grabación GPS libre inicia el mismo servicio de voz en segundo plano y anuncia hitos de distancia cada kilómetro. Cuando la grabación sigue un recorrido disponible, se envía la geometría al motor para recibir los avisos de giro y desvío. El cálculo geométrico no reemplaza la grabación original del track.

## Límites

El servicio exige permiso de ubicación precisa, GPS activo y una notificación persistente de Android. Una actividad sin trazado no puede ofrecer instrucciones de giro hacia un lugar. El aviso de desvío no calcula automáticamente una ruta nueva. La ruta importada tampoco acredita que el sendero siga transitable.

Las pruebas unitarias cubren proyección, distancia restante, detección de desvío, giros y separación de segmentos. Aún se requieren pruebas físicas de GPS, pantalla apagada, voz offline es-419 y modo avión en dispositivos reales.