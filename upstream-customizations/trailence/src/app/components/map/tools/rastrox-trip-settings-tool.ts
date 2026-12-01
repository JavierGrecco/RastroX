import { Router } from '@angular/router';
import { of } from 'rxjs';
import { MapTool, MapToolContext } from './tool.interface';

/** Map-menu shortcut to the standalone RastroX service and provider settings page. */
export class RastroxTripSettingsTool extends MapTool {
  constructor() {
    super();
    this.icon = 'key';
    this.label = 'Servicios e IA de RastroX';
    this.execute = (ctx: MapToolContext) => {
      void ctx.injector.get(Router).navigateByUrl('/rastrox-settings');
      return of(true);
    };
  }
}
