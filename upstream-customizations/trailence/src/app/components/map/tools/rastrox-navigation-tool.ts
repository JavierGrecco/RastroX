import { ActionSheetController, AlertController, ToastController } from '@ionic/angular';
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
      cssClass: 'rastrox-profile-alert',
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
    const actionSheets = ctx.injector.get(ActionSheetController);

    if (!status.active) {
      const startActivity = async (value: 'walking' | 'cycling' | 'kayak' | 'driving'): Promise<void> => {
        const labels = {walking: 'Caminata', cycling: 'Bicicleta', kayak: 'Kayak', driving: 'Auto'};
        try {
          await navigation.startActivity('Actividad GPS · ' + labels[value], value);
          const toast = await ctx.injector.get(ToastController).create({
            message: 'GPS iniciado · ' + labels[value] + '. Las mediciones usarán las unidades de esa actividad.',
            duration: 4500,
          });
          await toast.present();
        } catch (error) {
          const toast = await ctx.injector.get(ToastController).create({
            message: error instanceof Error ? error.message : String(error),
            color: 'danger',
            duration: 5000,
          });
          await toast.present();
        }
      };
      const sheet = await actionSheets.create({
        header: 'Comenzar actividad GPS',
        subHeader: 'Elegí el tipo de salida. Las métricas se adaptan a cada actividad.',
        cssClass: 'rastrox-navigation-sheet',
        buttons: [
          {text: 'Caminata · ritmo min/km', icon: 'walk', handler: () => startActivity('walking')},
          {text: 'Bicicleta · velocidad km/h', icon: 'bicycle', handler: () => startActivity('cycling')},
          {text: 'Kayak · velocidad en nudos', icon: 'boat-outline', handler: () => startActivity('kayak')},
          {text: 'Auto · velocidad km/h', icon: 'car', handler: () => startActivity('driving')},
          {text: 'Cancelar', role: 'cancel'},
        ],
      });
      await sheet.present();
      return true;
    }

    const summary = [
      status.name || 'Actividad GPS',
      status.paused ? 'Seguimiento pausado' : 'GPS activo',
      status.distanceCoveredMeters > 0
        ? (status.distanceCoveredMeters / 1000).toFixed(2) + ' km registrados'
        : '',
      status.voiceAvailable ? 'Voz offline lista' : 'Falta voz offline',
      status.message || status.instruction || '',
    ].filter(Boolean).join(' · ').slice(0, 280);
    const buttons: Array<{
      text: string;
      icon?: string;
      role?: 'cancel' | 'destructive';
      handler?: () => void | Promise<void>;
    }> = [
      {
        text: status.paused ? 'Reanudar seguimiento' : 'Pausar seguimiento',
        icon: status.paused ? 'play' : 'pause',
        handler: () => status.paused ? navigation.resume() : navigation.pause(),
      },
      {text: 'Repetir indicación', icon: 'volume-high', handler: () => navigation.repeatInstruction()},
      {text: 'Ajustes de voz', icon: 'settings', handler: () => navigation.openVoiceSettings()},
    ];

    if (navigation.canStreetReroute && navigation.streetRerouteEnabled) {
      buttons.push({
        text: 'Recalcular ahora por calles',
        icon: 'navigate',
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
      });
    }
    if (navigation.canStreetReroute) {
      buttons.push({
        text: navigation.streetRerouteEnabled ? 'Desactivar recálculo por calles' : 'Configurar recálculo por calles',
        icon: 'git-branch',
        handler: () => this.configureStreetReroute(ctx, navigation),
      });
    }
    buttons.push(
      {text: 'Finalizar navegación', icon: 'stop-circle', role: 'destructive', handler: () => navigation.stop()},
      {text: 'Cerrar', role: 'cancel'},
    );

    const sheet = await actionSheets.create({
      header: 'Navegación en vivo',
      subHeader: summary,
      cssClass: 'rastrox-navigation-sheet',
      buttons,
    });
    await sheet.present();
    return true;
  }
}
