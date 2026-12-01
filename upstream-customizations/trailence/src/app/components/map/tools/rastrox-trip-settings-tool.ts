import { AlertController, ToastController } from '@ionic/angular';
import { of } from 'rxjs';
import { RastroxTripPlanningService } from '@trailence/services/rastrox/rastrox-trip-planning.service';
import { MapTool, MapToolContext } from './tool.interface';

export class RastroxTripSettingsTool extends MapTool {

  constructor() {
    super();
    this.icon = 'key';
    this.label = 'Configurar APIs de viaje';
    this.visible = (ctx: MapToolContext) => ctx.injector.get(RastroxTripPlanningService).isSupported();
    this.execute = (ctx: MapToolContext) => {
      void this.configure(ctx).catch(error => this.notify(
        ctx,
        error instanceof Error ? error.message : String(error),
        'danger',
      ));
      return of(true);
    };
  }

  private async configure(ctx: MapToolContext): Promise<void> {
    const service = ctx.injector.get(RastroxTripPlanningService);
    const status = await service.credentialStatus();
    let entered: Record<string, string> = {};
    const alert = await ctx.injector.get(AlertController).create({
      header: 'Proveedores de planificación',
      subHeader: 'Las claves se cifran en Android Keystore y no se guardan en Git ni en la configuración web.',
      message: [
        'Orden automático: OpenRouter gratuito → Gemini → Groq → Cerebras (crédito inicial) → DeepSeek (pago por tokens) → OpenAI (pago).',
        'Los campos vacíos conservan las claves actuales. Las cuotas cambian y, si un proveedor responde sin saldo o limitado, RastroX prueba el siguiente.',
        '',
        'OpenRouter: ' + this.state(status.openRouterConfigured),
        'Gemini: ' + this.state(status.geminiConfigured),
        'Groq: ' + this.state(status.groqConfigured),
        'Cerebras: ' + this.state(status.cerebrasConfigured),
        'DeepSeek: ' + this.state(status.deepSeekConfigured),
        'OpenAI: ' + this.state(status.openAiConfigured),
        'Tavily Search: ' + this.state(status.tavilyConfigured) + ' (investigación web; plan gratuito con créditos mensuales)',
        'HeiGIT / openrouteservice: ' + this.state(status.openRouteServiceConfigured) + ' (rutas y alternativas)',
        '',
        'Para DeepSeek se usa deepseek-flash si no se configura otro modelo. OpenRouter usa openrouter/free.',
      ].join('<br>'),
      inputs: [
        {name: 'openRouterApiKey', type: 'password', placeholder: 'OpenRouter API key'},
        {name: 'geminiApiKey', type: 'password', placeholder: 'Google Gemini API key'},
        {name: 'groqApiKey', type: 'password', placeholder: 'Groq API key'},
        {name: 'cerebrasApiKey', type: 'password', placeholder: 'Cerebras API key'},
        {name: 'deepSeekApiKey', type: 'password', placeholder: 'DeepSeek API key'},
        {name: 'openAiApiKey', type: 'password', placeholder: 'OpenAI API key'},
        {name: 'tavilyApiKey', type: 'password', placeholder: 'Tavily Search API key (opcional)'},
        {name: 'openRouteServiceApiKey', type: 'password', placeholder: 'HeiGIT / openrouteservice API key'},
      ],
      buttons: [
        {text: 'Cancelar', role: 'cancel'},
        {text: 'Borrar todas las claves', role: 'clear', handler: () => true},
        {text: 'Guardar claves', role: 'confirm', handler: (data: Record<string, string>) => { entered = data ?? {}; return true; }},
      ],
    });
    await alert.present();
    const result = await alert.onDidDismiss();
    if (result.role === 'clear') {
      await service.clearCredentials();
      await this.notify(ctx, 'Se eliminaron todas las claves guardadas en este dispositivo.', 'success');
      return;
    }
    if (result.role !== 'confirm') return;

    const credentials: {
      openRouterApiKey?: string; geminiApiKey?: string; groqApiKey?: string;
      cerebrasApiKey?: string; deepSeekApiKey?: string; openAiApiKey?: string;
      tavilyApiKey?: string; openRouteServiceApiKey?: string;
    } = {};
    for (const key of [
      'openRouterApiKey', 'geminiApiKey', 'groqApiKey', 'cerebrasApiKey',
      'deepSeekApiKey', 'openAiApiKey', 'tavilyApiKey', 'openRouteServiceApiKey',
    ]) {
      const value = entered[key]?.trim();
      if (value) credentials[key] = value;
    }
    if (Object.keys(credentials).length > 0) await service.saveCredentials(credentials);

    const models = service.getSettings().models;
    const modelInputs = await ctx.injector.get(AlertController).create({
      header: 'Modelos preferidos (opcional)',
      message: 'Dejá vacío para omitir ese proveedor. Los identificadores de modelo pueden cambiar; usá los nombres actuales que indique cada proveedor.',
      inputs: [
        {name: 'gemini', type: 'text', placeholder: 'Modelo Gemini (ej. modelo Flash vigente)', value: models.gemini ?? ''},
        {name: 'groq', type: 'text', placeholder: 'Modelo Groq vigente', value: models.groq ?? ''},
        {name: 'cerebras', type: 'text', placeholder: 'Modelo Cerebras vigente', value: models.cerebras ?? ''},
        {name: 'openai', type: 'text', placeholder: 'Modelo OpenAI vigente', value: models.openai ?? ''},
      ],
      buttons: [
        {text: 'Omitir', role: 'cancel'},
        {text: 'Guardar modelos', role: 'confirm'},
      ],
    });
    await modelInputs.present();
    const modelResult = await modelInputs.onDidDismiss();
    if (modelResult.role === 'confirm') {
      const values = (modelResult.data?.values ?? {}) as Record<string, string>;
      service.saveSettings({
        models: {
          gemini: values['gemini']?.trim() || undefined,
          groq: values['groq']?.trim() || undefined,
          cerebras: values['cerebras']?.trim() || undefined,
          openai: values['openai']?.trim() || undefined,
        },
      });
    }
    const after = await service.credentialStatus();
    await this.notify(ctx,
      'Configuración guardada. Proveedores listos: ' +
        [after.openRouterConfigured && 'OpenRouter', after.geminiConfigured && 'Gemini',
          after.groqConfigured && 'Groq', after.cerebrasConfigured && 'Cerebras',
          after.deepSeekConfigured && 'DeepSeek', after.openAiConfigured && 'OpenAI',
          after.tavilyConfigured && 'Tavily', after.openRouteServiceConfigured && 'HeiGIT']
          .filter(Boolean).join(', '),
      'success');
  }

  private state(value: boolean): string {
    return value ? 'configurado' : 'no configurado';
  }

  private async notify(ctx: MapToolContext, message: string, color: 'success' | 'danger'): Promise<void> {
    const toast = await ctx.injector.get(ToastController).create({message, color, duration: 6500, position: 'bottom'});
    await toast.present();
  }

}
