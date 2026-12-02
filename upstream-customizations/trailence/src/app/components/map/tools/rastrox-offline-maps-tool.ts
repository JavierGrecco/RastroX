import { AlertController } from '@ionic/angular';
import { of } from 'rxjs';
import { MapTool, MapToolContext } from './tool.interface';
import { RastroxImportMapPackTool } from './rastrox-import-map-pack-tool';
import { RastroxBRouterSegmentsTool } from './rastrox-brouter-segments-tool';

/**
 * Single entry point for offline map preparation, available from every shared map.
 * Base cartography and outdoor routing data are independent packages.
 */
export class RastroxOfflineMapsTool extends MapTool {

  constructor() {
    super();
    this.icon = 'layers';
    this.label = 'Mapas sin conexión';
    this.visible = () => true;
    this.execute = (ctx: MapToolContext) => {
      void this.openMenu(ctx).catch(error => this.notifyError(
        ctx,
        error instanceof Error ? error.message : String(error),
      ));
      return of(true);
    };
  }

  private async openMenu(ctx: MapToolContext): Promise<void> {
    const alert = await ctx.injector.get(AlertController).create({
      header: 'Preparar mapas sin conexión',
      message: [
        'La cartografía online de OpenStreetMap requiere Internet y solo carga las teselas que estás viendo.',
        '',
        '<b>Cartografía base offline</b>: importá un paquete de un proveedor que permita expresamente guardarlo y usarlo sin conexión. No generes paquetes offline desde tile.openstreetmap.org.',
        '<b>Datos de ruteo outdoor</b>: el paquete BRouter permite calcular recorridos sin Internet, solo en las regiones incluidas.',
        '',
        'Son datos distintos: instalar BRouter no instala el mapa visual. RastroX no descarga regiones ni hace prefetch de teselas.',
      ].join('<br>'),
      buttons: [
        {text: 'Importar cartografía base', role: 'cartography'},
        {text: 'Importar datos de ruteo outdoor', role: 'routing'},
        {text: 'Cancelar', role: 'cancel'},
      ],
    });
    await alert.present();
    const dismissed = await alert.onDidDismiss();

    if (dismissed.role === 'cartography') {
      new RastroxImportMapPackTool().execute?.(ctx, new Event('click'));
    } else if (dismissed.role === 'routing') {
      new RastroxBRouterSegmentsTool().execute?.(ctx, new Event('click'));
    }
  }

  private async notifyError(ctx: MapToolContext, message: string): Promise<void> {
    const alert = await ctx.injector.get(AlertController).create({
      header: 'No se pudo abrir Mapas sin conexión',
      message,
      buttons: ['Aceptar'],
    });
    await alert.present();
  }

}
