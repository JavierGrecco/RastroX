import { AlertController } from '@ionic/angular';
import { from, Observable } from 'rxjs';
import { RastroxNavigationService } from '@trailence/services/rastrox/rastrox-navigation.service';
import { MapTool, MapToolContext } from './tool.interface';

export class RastroxNavigationTool extends MapTool {
  constructor() {
    super();
    this.icon = 'location';
    this.label = 'Navegación GPS';
    this.visible = (ctx: MapToolContext) => ctx.injector.get(RastroxNavigationService).active;
    this.execute = (ctx: MapToolContext): Observable<boolean> =>
      from(this.openControls(ctx));
  }

  private async openControls(ctx: MapToolContext): Promise<boolean> {
    const navigation = ctx.injector.get(RastroxNavigationService);
    const status = await navigation.refreshStatus();
    if (!status.active) return true;

    const alert = await ctx.injector.get(AlertController).create({
      header: 'Navegación en vivo',
      message: [
        status.name,
        status.paused ? 'Seguimiento pausado.' : 'GPS activo.',
        status.instruction || status.message,
        status.voiceAvailable
          ? 'Voz offline en español latinoamericano disponible.'
          : 'Falta instalar una voz offline de español latinoamericano en Android.',
      ].filter(Boolean).join(' '),
      buttons: [
        {
          text: status.paused ? 'Reanudar' : 'Pausar',
          handler: () => status.paused ? navigation.resume() : navigation.pause(),
        },
        {
          text: 'Repetir indicación',
          handler: () => navigation.repeatInstruction(),
        },
        {
          text: 'Ajustes de voz',
          handler: () => navigation.openVoiceSettings(),
        },
        {
          text: 'Finalizar navegación',
          role: 'destructive',
          handler: () => navigation.stop(),
        },
        {text: 'Cerrar', role: 'cancel'},
      ],
    });
    await alert.present();
    return true;
  }
}
