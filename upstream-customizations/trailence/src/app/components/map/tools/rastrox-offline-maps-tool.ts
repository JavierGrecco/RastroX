import { AlertController } from '@ionic/angular';
import { of } from 'rxjs';
import { MapTool, MapToolContext } from './tool.interface';
import { RastroxImportMapPackTool } from './rastrox-import-map-pack-tool';
import { RastroxBRouterSegmentsTool } from './rastrox-brouter-segments-tool';
import { RastroxBRouterService } from '@trailence/services/rastrox/rastrox-brouter.service';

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
    const routerSummary = await this.getBRouterSummary(ctx);
    const alert = await ctx.injector.get(AlertController).create({
      cssClass: 'rastrox-offline-maps-alert',
      header: 'Estado y preparación offline',
      message: [
        '<p><strong>1. Cartografía visual</strong></p>',
        '<p>La caché actual de teselas no permite inventariar con fiabilidad paquetes o regiones instaladas. Para verificar un viaje concreto, usá <strong>Comprobar preparación offline</strong> en el Planificador: revisa el corredor del recorrido y los niveles de zoom compatibles, sin descargar nada.</p>',
        '<p><strong>Cómo preparar el mapa:</strong> importá un ZIP de un proveedor que permita expresamente guardar y usar sus teselas sin conexión. No generes paquetes offline desde tile.openstreetmap.org.</p>',
        '<hr>',
        '<p><strong>2. Ruteo outdoor (BRouter)</strong></p>',
        routerSummary,
        '<p>Los datos BRouter son independientes del mapa visual. Sirven para calcular rutas de trekking y bicicleta dentro de las regiones instaladas; no reemplazan la cartografía ni se usan para conducción.</p>',
        '<p><strong>Importante:</strong> RastroX no descarga regiones ni hace prefetch de teselas. Esta consulta de estado es local y no contacta proveedores.</p>',
      ].join(''),
      buttons: [
        {text: 'Importar cartografía base', role: 'cartography'},
        {text: 'Importar datos de ruteo outdoor', role: 'routing'},
        {text: 'Cerrar', role: 'cancel'},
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

  /**
   * Reads only the Android BRouter plugin's installed files and manifest.
   * No network requests or route calculations are performed here.
   */
  private async getBRouterSummary(ctx: MapToolContext): Promise<string> {
    const router = ctx.injector.get(RastroxBRouterService);
    if (!router.isSupported()) {
      return '<p>El inventario de regiones BRouter está disponible en Android. En esta plataforma no se puede consultar.</p>';
    }

    try {
      const status = await router.getStatus();
      if (!status) return '<p>No se pudo obtener el estado local de BRouter.</p>';

      const segmentCount = Number.isFinite(status.segmentsInstalled) ? status.segmentsInstalled : 0;
      const profiles = (status.profiles ?? []).map(profile => this.escapeHtml(profile)).join(', ');
      const regionRows = (status.regions ?? []).map(region => {
        const name = this.escapeHtml(region.name || region.id);
        const date = region.dataDate ? ' · datos ' + this.escapeHtml(region.dataDate) : '';
        const count = Number.isFinite(region.segmentsInstalled) ? region.segmentsInstalled : 0;
        return '<li><strong>' + name + '</strong>' + date + ' · ' + count + ' segmentos</li>';
      }).join('');

      const state = segmentCount <= 0
        ? 'Sin segmentos regionales instalados'
        : !(status.profiles ?? []).length
          ? 'Hay segmentos, pero faltan perfiles de ruteo'
          : 'Datos regionales instalados';

      return [
        '<p><strong>Estado:</strong> ' + state + '</p>',
        '<p><strong>Motor:</strong> ' + this.escapeHtml(status.engineVersion || 'no informado') +
          ' · <strong>Segmentos:</strong> ' + segmentCount + '</p>',
        '<p><strong>Perfiles:</strong> ' + (profiles || 'ninguno disponible') + '</p>',
        regionRows
          ? '<p><strong>Regiones disponibles:</strong></p><ul>' + regionRows + '</ul>'
          : '<p>No hay regiones BRouter instaladas.</p>',
      ].join('');
    } catch (error) {
      const detail = this.escapeHtml(error instanceof Error ? error.message : String(error));
      return '<p>No se pudo consultar el inventario local de BRouter: ' + detail + '</p>';
    }
  }

  private escapeHtml(value: string): string {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return value.replace(/[&<>"']/g, character => entities[character] ?? character);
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
