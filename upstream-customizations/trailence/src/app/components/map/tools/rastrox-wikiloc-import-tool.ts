import { AlertController } from '@ionic/angular';
import { firstValueFrom, of } from 'rxjs';
import { TrailCollectionService } from '@trailence/services/database/trail-collection.service';
import { openImportTrailsFileDialog } from '@trailence/services/functions/import';
import { MapTool, MapToolContext } from './tool.interface';

/**
 * Guided, user-initiated import of a route previously downloaded from Wikiloc.
 * RastroX never contacts Wikiloc or downloads tracks automatically.
 */
export class RastroxWikilocImportTool extends MapTool {

  constructor() {
    super();
    this.icon = 'download';
    this.label = 'Importar ruta Wikiloc';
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
      header: 'Importar recorrido de Wikiloc',
      message: [
        '1. En Wikiloc, abrí la ficha de la ruta y elegí Descargar → Archivo → GPX.',
        '2. Seleccioná Ruta original e incluí los Puntos de Interés (waypoints), si están disponibles.',
        '3. Guardá el GPX en el teléfono y seleccionalo en el explorador que se abrirá.',
        '',
        'RastroX lo importa en Mis recorridos para verlo y utilizarlo sin conexión. Se conservan los datos que incluya el archivo; distancia y desnivel también se calculan desde la geometría.',
        '',
        'La importación es local y personal. No se descargan mapas, fotos ni comentarios de Wikiloc, y no se consulta su catálogo desde RastroX.',
      ].join('<br>'),
      buttons: [
        {text: 'Cancelar', role: 'cancel'},
        {text: 'Elegir archivo GPX', role: 'confirm'},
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
