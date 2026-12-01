import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Trail } from '@trailence/model/trail';

@Component({
  selector: 'app-rastrox-external-route-info',
  template: `
    @if (trail?.externalMetadata; as metadata) {
      <section class="rastrox-external-route-info">
        <h3>Información conservada del archivo original</h3>
        @if (metadata.provider) {
          <div><strong>Fuente:</strong> {{metadata.provider}}</div>
        }
        @if (metadata.author) {
          <div><strong>Autor/a publicado:</strong> {{metadata.author}}</div>
        }
        @if (metadata.activityLabel) {
          <div><strong>Actividad publicada:</strong> {{metadata.activityLabel}}</div>
        }
        @if (metadata.difficulty) {
          <div><strong>Dificultad publicada:</strong> {{metadata.difficulty}}</div>
        }
        @if (metadata.technicalDifficulty) {
          <div><strong>Dificultad técnica:</strong> {{metadata.technicalDifficulty}}</div>
        }
        @if (metadata.physicalDifficulty) {
          <div><strong>Dificultad física:</strong> {{metadata.physicalDifficulty}}</div>
        }
        @if (metadata.publishedDistance) {
          <div><strong>Distancia publicada:</strong> {{metadata.publishedDistance}}</div>
        }
        @if (metadata.publishedAscent) {
          <div><strong>Ascenso publicado:</strong> {{metadata.publishedAscent}}</div>
        }
        @if (metadata.publishedDescent) {
          <div><strong>Descenso publicado:</strong> {{metadata.publishedDescent}}</div>
        }
        @if (metadata.publishedDuration) {
          <div><strong>Duración publicada:</strong> {{metadata.publishedDuration}}</div>
        }
        @if (metadata.license) {
          <div><strong>Licencia indicada:</strong> {{metadata.license}}</div>
        }
        @if (metadata.keywords?.length) {
          <div><strong>Etiquetas:</strong> {{metadata.keywords?.join(' · ')}}</div>
        }
        @if (metadata.sourceUrl) {
          <div class="source-url"><strong>Enlace de origen:</strong> {{metadata.sourceUrl}}</div>
        }
        <p>Estos valores se muestran tal como aparecen en el GPX. La distancia, el desnivel y la evaluación orientativa de RastroX se calculan por separado sobre los puntos importados.</p>
      </section>
    }
  `,
  styles: [`
    .rastrox-external-route-info {
      margin: 12px 0;
      padding: 12px 14px;
      border: 1px solid var(--ion-color-step-150, #dedede);
      border-radius: 12px;
      background: var(--ion-card-background, var(--ion-background-color));
      color: var(--ion-text-color);
      overflow-wrap: anywhere;
    }
    h3 { margin: 0 0 9px; font-size: 0.96rem; }
    div { margin: 5px 0; font-size: 0.88rem; }
    p { margin: 9px 0 0; font-size: 0.8rem; color: var(--ion-color-medium); }
    .source-url { user-select: text; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RastroxExternalRouteInfoComponent {
  @Input() trail?: Trail;
}
