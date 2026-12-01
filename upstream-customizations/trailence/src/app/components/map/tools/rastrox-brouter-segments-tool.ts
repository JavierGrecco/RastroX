import { ToastController } from '@ionic/angular';
import { RastroxBRouterService } from '@trailence/services/rastrox/rastrox-brouter.service';
import { MapTool, MapToolContext } from './tool.interface';
import { of } from 'rxjs';

export class RastroxBRouterSegmentsTool extends MapTool {

  constructor() {
    super();
    this.icon = 'folder-plus';
    this.label = 'Importar región BRouter';
    this.visible = (ctx: MapToolContext) => ctx.injector.get(RastroxBRouterService).isSupported();
    this.execute = (ctx: MapToolContext) => {
      const router = ctx.injector.get(RastroxBRouterService);
      const toastController = ctx.injector.get(ToastController);
      void router.importSegmentsPack().then(async result => {
        if (result.cancelled) return;
        const message =
          'Región ' + (result.regionName ?? result.regionId ?? '') +
          ': ' + (result.segmentsImported ?? 0) + ' segmentos verificados e instalados.';
        const toast = await toastController.create({
          message,
          color: 'success',
          duration: 7000,
          position: 'bottom',
        });
        await toast.present();
      }).catch(async error => {
        const detail = error instanceof Error ? error.message : String(error);
        const toast = await toastController.create({
          message: 'No se pudo importar la región BRouter: ' + detail,
          color: 'danger',
          duration: 8000,
          position: 'bottom',
        });
        await toast.present();
      });
      return of(true);
    };
  }

}
