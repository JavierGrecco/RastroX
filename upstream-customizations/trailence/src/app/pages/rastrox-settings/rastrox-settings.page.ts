import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AlertController, IonButton, IonCheckbox, IonContent, IonInput, IonItem, IonLabel,
  IonList, IonSelect, IonSelectOption, IonText, IonIcon, IonSegment, IonSegmentButton,
} from '@ionic/angular';
import { HeaderComponent } from '@trailence/components/header/header.component';
import { PreferencesService } from '@trailence/services/preferences/preferences.service';
import { ThemeType } from '@trailence/services/preferences/preferences';
import {
  RASTROX_AI_PROVIDERS, RastroxAiProvider, RastroxTripPlanningService,
  RastroxTripSettings,
} from '@trailence/services/rastrox/rastrox-trip-planning.service';

@Component({
  selector: 'app-rastrox-settings',
  templateUrl: './rastrox-settings.page.html',
  styleUrl: './rastrox-settings.page.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, HeaderComponent, IonContent, IonButton, IonInput, IonItem, IonLabel, IonList, IonSelect, IonSelectOption, IonCheckbox, IonText, IonIcon, IonSegment, IonSegmentButton],
})
export class RastroxSettingsPage {
  public readonly providers = RASTROX_AI_PROVIDERS;
  public status?: Awaited<ReturnType<RastroxTripPlanningService['credentialStatus']>>;
  public settings: RastroxTripSettings;
  public priority: Record<RastroxAiProvider, number> = {
    openrouter: 1, gemini: 2, groq: 3, cerebras: 4, deepseek: 5, openai: 6,
  };
  public keys = {
    openRouterApiKey: '', geminiApiKey: '', groqApiKey: '', cerebrasApiKey: '',
    deepSeekApiKey: '', openAiApiKey: '', tavilyApiKey: '', openRouteServiceApiKey: '',
  };
  public models: Record<RastroxAiProvider, string> = {
    openrouter: 'openrouter/free', gemini: '', groq: '', cerebras: '', deepseek: 'deepseek-flash', openai: '',
  };
  public message = '';
  public error = '';
  public saving = false;

  constructor(
    private readonly planning: RastroxTripPlanningService,
    public readonly appearance: PreferencesService,
  ) {
    this.settings = this.planning.getSettings();
    for (const [index, provider] of this.settings.providerOrder.entries()) this.priority[provider] = index + 1;
    for (const provider of this.providers) this.models[provider.id] = this.settings.models[provider.id] ?? this.models[provider.id];
    void this.refresh();
  }

  public setTheme(value: unknown): void {
    if (value === 'LIGHT' || value === 'INTERMEDIATE' || value === 'DARK' || value === 'SYSTEM') {
      this.appearance.setTheme(value as ThemeType);
    }
  }

  configured(provider: RastroxAiProvider): boolean {
    if (!this.status) return false;
    const key = provider === 'openrouter' ? 'openRouterConfigured'
      : provider === 'deepseek' ? 'deepSeekConfigured'
      : provider === 'openai' ? 'openAiConfigured'
      : provider === 'gemini' ? 'geminiConfigured'
      : provider === 'groq' ? 'groqConfigured' : 'cerebrasConfigured';
    return this.status[key];
  }

  async refresh(): Promise<void> {
    try {
      this.status = await this.planning.credentialStatus();
    } catch (error) {
      this.error = error instanceof Error ? error.message : String(error);
    }
  }

  async save(): Promise<void> {
    this.saving = true;
    this.error = '';
    this.message = '';
    try {
      const credentials = Object.fromEntries(Object.entries(this.keys).filter(([, value]) => value.trim().length > 0)) as typeof this.keys;
      if (Object.values(credentials).some(Boolean)) await this.planning.saveCredentials(credentials);
      const providerOrder = [...this.providers]
        .sort((a, b) => this.priority[a.id] - this.priority[b.id])
        .map(provider => provider.id);
      this.settings = this.planning.saveSettings({
        ...this.settings,
        providerOrder,
        models: Object.fromEntries(this.providers.map(provider => [provider.id, this.models[provider.id].trim() || undefined])) as RastroxTripSettings['models'],
      });
      await this.refresh();
      this.message = 'Configuración guardada. Las claves quedan cifradas en Android Keystore.';
      this.keys = {openRouterApiKey:'',geminiApiKey:'',groqApiKey:'',cerebrasApiKey:'',deepSeekApiKey:'',openAiApiKey:'',tavilyApiKey:'',openRouteServiceApiKey:''};
    } catch (error) {
      this.error = error instanceof Error ? error.message : String(error);
    } finally {
      this.saving = false;
    }
  }

  async clear(): Promise<void> {
    await this.planning.clearCredentials();
    await this.refresh();
    this.message = 'Se borraron todas las claves de este dispositivo.';
  }

}
