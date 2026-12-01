import { AlertController } from '@ionic/angular';
import { firstValueFrom, of } from 'rxjs';
import { TrailCollectionService } from '@trailence/services/database/trail-collection.service';
import { openImportTrailsFileDialog } from '@trailence/services/functions/import';
import { MapTool, MapToolContext } from './tool.interface';

/**
 * Guided, user-initiated import for files exported from Strava, Komoot, Wikiloc,
 * Garmin and compatible GPS devices. No third-party account is accessed here.
 */
export class RastroxWikilocImportTool extends MapTool {

  constructor() {
    super();
    this.icon = 'download';
    this.label = 'Importar recorridos y actividades';
    this.visible = () => true;
    this.execute = (ctx: MapToolContext) => {
      void this.importFromFile(ctx).catch(error => this.notifyError(
        ctx,
        error instanceof Error ? error.message : String(error),
      ));
      return of(true);
    };
  }

  private async importFromFile(ctx: MapToolContext): Promise<void> {
    const alert = await ctx.injector.get(AlertController).create({
      header: 'Importar desde Strava, Komoot u otro GPS',
      message: [
        'Strava: exportá la actividad como GPX, TCX o FIT si el formato está disponible para esa actividad.',
        'Komoot: en Perfil, abrí una ruta guardada o actividad completada y descargá el GPX. Komoot no incluye en ese archivo los POI ni waypoints de planificación.',
        'Wikiloc, Garmin y otros GPS: exportá GPX, TCX o FIT. También se admiten KML/KMZ y varios archivos en una misma selección.',
        '',
        'Guardá los archivos en el teléfono y seleccionalos en el explorador. RastroX los procesa localmente y los agrega a Mis recorridos.',
        '',
        'No se solicitan contraseñas ni se conectan cuentas externas en este flujo. La conexión directa con Strava mediante OAuth todavía no está implementada.',
        'La geometría, métricas y puntos de interés se conservan solo cuando el archivo realmente los contiene.',
      ].join('<br>'),
      buttons: [
        {text: 'Cancelar', role: 'cancel'},
        {text: 'Elegir archivos', role: 'confirm'},
      ],
    });
    await alert.present();
    const dismissed = await alert.onDidDismiss();
    if (dismissed.role !== 'confirm') return;

    const collection = await firstValueFrom(ctx.injector.get(TrailCollectionService).getMyTrails$());
    if (!collection) throw new Error('No se encontró la colección local Mis recorridos.');
    openImportTrailsFileDialog(ctx.injector, collection);
  }

  private async notifyError(ctx: MapToolContext, message: string): Promise<void> {
    const toast = await ctx.injector.get(AlertController).create({
      header: 'No se pudo iniciar la importación',
      message,
      buttons: ['Aceptar'],
    });
    await toast.present();
  }

}
