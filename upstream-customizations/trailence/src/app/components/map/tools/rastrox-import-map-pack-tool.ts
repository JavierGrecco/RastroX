import { ToastController } from '@ionic/angular';
import { FileService } from '@trailence/services/file/file.service';
import { OpenFileRequest } from '@trailence/services/file/file.interface';
import { RastroxMapPackResult, RastroxMapPackService } from '@trailence/services/rastrox/rastrox-map-pack.service';
import { MapTool, MapToolContext } from './tool.interface';
import { of } from 'rxjs';

export class RastroxImportMapPackTool extends MapTool {

  constructor() {
    super();
    this.icon = 'folder-open';
    this.label = 'Importar mapa offline';
    this.execute = (ctx: MapToolContext) => {
      const injector = ctx.injector;
      const importer = injector.get(RastroxMapPackService);
      injector.get(FileService).openFileDialog(new OpenFileRequest<undefined, RastroxMapPackResult>(
        'Paquete de mapas RastroX',
        [{mime: 'application/zip', extensions: ['zip']}],
        false,
        async () => undefined,
        async (_index, _total, _state, _fileName, content) => importer.importZip(content),
        (_state, results, errors) => {
          const toastController = injector.get(ToastController);
          let message: string;
          let color: 'danger' | 'success';
          if (errors.length > 0) {
            const detail = errors[0] instanceof Error ? errors[0].message : String(errors[0]);
            message = 'No se pudo importar el mapa: ' + detail;
            color = 'danger';
          } else if (results.length === 0) {
            return;
          } else {
            const total = results.reduce((sum, result) => sum + result.total, 0);
            const imported = results.reduce((sum, result) => sum + result.imported, 0);
            const skipped = results.reduce((sum, result) => sum + result.skipped, 0);
            const layers = [...new Set(results.map(result => result.layerName))];
            message = 'Capa ' + layers.join(', ') + ': ' + imported + ' teselas importadas, ' + skipped + ' ya existentes.';
            if (total === 0) message = 'El paquete no contiene teselas.';
            color = 'success';
          }
          void toastController.create({message, color, duration: 7000, position: 'bottom'})
            .then(toast => toast.present());
        },
      ));
      return of(true);
    };
  }

}
