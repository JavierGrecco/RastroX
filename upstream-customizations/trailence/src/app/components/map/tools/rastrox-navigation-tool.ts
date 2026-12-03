import { AlertController, ToastController } from '@ionic/angular';
import { from, Observable } from 'rxjs';
import { RastroxNavigationService } from '@trailence/services/rastrox/rastrox-navigation.service';
import { MapTool, MapToolContext } from './tool.interface';

export class RastroxNavigationTool extends MapTool {
  constructor() {
    super();
    this.icon = 'location';
    this.label = 'Navegación GPS / Actividad';
    this.visible = (ctx: MapToolContext) => ctx.injector.get(RastroxNavigationService).supported;
    this.execute = (ctx: MapToolContext): Observable<boolean> =>
      from(this.openControls(ctx));
  }

  private async configureStreetReroute(
    ctx: MapToolContext,
    navigation: RastroxNavigationService,
  ): Promise<void> {
    if (navigation.streetRerouteEnabled) {
      navigation.disableStreetReroute();
      const toast = await ctx.injector.get(ToastController).create({
        message: 'Recálculo automático por calles desactivado.',
        duration: 3000,
      });
      await toast.present();
      return;
    }

    const alert = await ctx.injector.get(AlertController).create({
      header: 'Recálculo automático solo por calles',
      message: 'Cuando te alejes de la ruta, RastroX comprobará que estés sobre una calle pública y pedirá una alternativa entre tu posición GPS y el destino. Se enviarán tu posición y el destino a OpenStreetMap/Overpass y OpenRouteService. No se recalcula sobre senderos, huellas, tracks, escalones ni vías desconocidas. La función requiere Internet y una clave de OpenRouteService.',
      inputs: [
        {type: 'radio', label: 'A pie · caminar, trotar o trekking por calles', value: 'foot-walking', checked: true},
        {type: 'radio', label: 'Bicicleta · calles y ciclovías', value: 'cycling-regular'},
        {type: 'radio', label: 'Conducción / 4x4 · solo calles y carreteras', value: 'driving-car'},
      ],
      buttons: [
        {text: 'Cancelar', role: 'cancel'},
        {
          text: 'Aceptar y activar',
          handler: async (profile: 'foot-walking' | 'cycling-regular' | 'driving-car') => {
            try {
              await navigation.enableStreetReroute(profile);
              const toast = await ctx.injector.get(ToastController).create({
                message: 'Listo. RastroX solo recalculará cuando confirme una calle compatible.',
                duration: 4000,
              });
              await toast.present();
              return true;
            } catch (error) {
              const toast = await ctx.injector.get(ToastController).create({
                message: error instanceof Error ? error.message : String(error),
                duration: 5000,
                color: 'danger',
              });
              await toast.present();
              return false;
            }
          },
        },
      ],
    });
    await alert.present();
  }

  private async openControls(ctx: MapToolContext): Promise<boolean> {
    const navigation = ctx.injector.get(RastroxNavigationService);
    const status = await navigation.refreshStatus();
    if (!status.active) {
      const alert = await ctx.injector.get(AlertController).create({
        header: 'Iniciar GPS por actividad',
        message: 'Elegí el tipo de actividad. RastroX aplicará filtros de velocidad y mediciones acordes, sin convertir una grabación libre en una ruta por calles.',
        inputs: [
          {type: 'radio', label: 'Caminando · ritmo min/km', value: 'walking', checked: true},
          {type: 'radio', label: 'Bicicleta · velocidad km/h', value: 'cycling'},
          {type: 'radio', label: 'Kayak · velocidad en nudos', value: 'kayak'},
          {type: 'radio', label: 'Auto · velocidad km/h', value: 'driving'},
        ],
        buttons: [
          {text: 'Cancelar', role: 'cancel'},
          {
            text: 'Iniciar GPS',
            handler: async (value: 'walking' | 'cycling' | 'kayak' | 'driving') => {
              try {
                const labels = {walking: 'Caminata', cycling: 'Bicicleta', kayak: 'Kayak', driving: 'Auto'};
                await navigation.startActivity('Actividad GPS · ' + labels[value], value);
                const toast = await ctx.injector.get(ToastController).create({
                  message: 'GPS iniciado · ' + labels[value] + '. Las mediciones usarán las unidades de esa actividad.', duration: 4500,
                });
                await toast.present();
                return true;
              } catch (error) {
                const toast = await ctx.injector.get(ToastController).create({
                  message: error instanceof Error ? error.message : String(error), color: 'danger', duration: 5000,
                });
                await toast.present();
                return false;
              }
            },
          },
        ],
      });
      await alert.present();
      return true;
    }

    const alert = await ctx.injector.get(AlertController).create({
      header: 'Navegación en vivo',
      message: [
        status.name,
        status.paused ? 'Seguimiento pausado.' : 'GPS activo.',
        status.message || status.instruction,
        status.distanceCoveredMeters > 0
          ? 'Distancia ' + (status.distanceCoveredMeters / 1000).toFixed(2) + ' km.'
          : '',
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
        ...(navigation.canStreetReroute && navigation.streetRerouteEnabled ? [{
          text: 'Recalcular ahora por calles',
          handler: async () => {
            try {
              await navigation.recalculateStreetRouteNow();
              const toast = await ctx.injector.get(ToastController).create({
                message: 'Solicitud de recálculo enviada. Se conservará la ruta actual si la calle o la alternativa no se pueden confirmar.',
                duration: 4500,
              });
              await toast.present();
            } catch (error) {
              const toast = await ctx.injector.get(ToastController).create({
                message: error instanceof Error ? error.message : String(error),
                duration: 5000,
                color: 'danger',
              });
              await toast.present();
            }
          },
        }] : []),
        ...(navigation.canStreetReroute ? [{
          text: navigation.streetRerouteEnabled ? 'Desactivar recálculo por calles' : 'Configurar recálculo por calles',
          handler: () => this.configureStreetReroute(ctx, navigation),
        }] : []),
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
