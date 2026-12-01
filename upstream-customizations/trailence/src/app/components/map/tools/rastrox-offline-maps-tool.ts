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
        'Elegí qué necesitás instalar. Son dos tipos de datos independientes:',
        '',
        '<b>Cartografía base</b>: permite visualizar el mapa sin Internet.',
        '<b>Datos de ruteo outdoor</b>: permiten calcular recorridos con BRouter sin Internet, solo en las regiones incluidas.',
        '',
        'Importar uno no instala el otro. RastroX no descarga estos paquetes automáticamente.',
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
