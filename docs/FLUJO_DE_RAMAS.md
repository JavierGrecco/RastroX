# Política de ramas de RastroX

## Rama estable

`main` es la única rama permanente y la fuente de verdad del proyecto. No se acumulan ramas `develop`, `release` o copias paralelas.

## Trabajo nuevo

1. Crear una rama corta desde el `main` más reciente.
2. Trabajar en un único objetivo por rama.
3. Abrir un Pull Request contra `main`.
4. Ejecutar CI en el PR: pruebas del upstream y compilación del APK Android.
5. Fusionar con **squash** cuando CI esté verde.
6. Eliminar la rama de trabajo después de fusionarla.

No mantener ramas de larga duración. Antes de abrir un PR nuevo, sincronizar la rama con `main`; no seguir desarrollando sobre una rama antigua ni acumular commits detrás de la rama estable.

## Limpieza automática

`.github/workflows/clean-merged-branches.yml` se ejecuta:
- cuando se actualiza `main`;
- cuando se cierra un PR fusionado;
- semanalmente;
- manualmente desde GitHub Actions mediante **Run workflow**.

El workflow solo elimina ramas que cumplen todas estas condiciones:
- su PR fue fusionado contra `main`;
- pertenecen al mismo repositorio;
- no hay otro PR abierto que las use;
- el SHA actual de la rama coincide exactamente con el SHA de la cabeza del PR fusionado.

Si alguien reutiliza una rama y agrega commits, el SHA deja de coincidir y la limpieza la conserva. Las ramas protegidas o sin permisos también quedan intactas. Nunca se elimina `main`.

Durante la consolidación de diciembre de 2026, el push final a `main` también elimina, si no tienen un PR abierto, estas ramas reemplazadas por la integración unificada: `feat/brouter-maneuver-guidance`, `feat/integrated-tts-navigation`, `feat/tts-offline-latino` y `feature/brouter-offline-engine`. La rama del PR fusionado se elimina con la regla de SHA exacto indicada arriba. Así el repositorio vuelve a quedar con `main` como única rama permanente y sin ramas paralelas antiguas.

## Integración continua

Android CI se ejecuta en cada actualización de `main` y en cada actualización de un PR dirigido a `main`. Los pushes sueltos a ramas de trabajo no duplican una ejecución: se validan a través de su PR.

## Historial

Las fusiones usan squash para mantener el historial de `main` legible. Los commits que forman parte de una función quedan recogidos en un commit de integración, y la rama temporal se elimina después. El código y la documentación se conservan en `main`; no se necesita mantener las ramas ya fusionadas como archivo histórico.
