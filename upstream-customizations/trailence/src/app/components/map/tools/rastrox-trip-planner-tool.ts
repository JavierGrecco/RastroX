import { Router } from '@angular/router';
import { of } from 'rxjs';
import { MapTool, MapToolContext } from './tool.interface';

/** Map-menu shortcut to the dedicated, full-screen RastroX trip-planning module. */
export class RastroxTripPlannerTool extends MapTool {
  constructor() {
    super();
    this.icon = 'map';
    this.label = 'Abrir planificador de viajes';
    this.execute = (ctx: MapToolContext) => {
      void ctx.injector.get(Router).navigateByUrl('/rastrox-trips');
      return of(true);
    };
  }
}
