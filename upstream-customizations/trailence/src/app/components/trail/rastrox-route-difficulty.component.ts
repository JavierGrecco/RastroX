import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Track } from '@trailence/model/track';
import { TrailActivity } from '@trailence/model/dto/trail-activity';
import { I18nService } from '@trailence/services/i18n/i18n.service';
import { evaluateRouteDifficulty, RouteDifficultyAssessment } from '@trailence/services/rastrox/route-difficulty';

@Component({
  selector: 'app-rastrox-route-difficulty',
  template: `
    @if (assessment; as result) {
      <section class="rastrox-route-difficulty">
        <div class="difficulty-heading">
          <strong>{{i18n.texts.pages.rastrox_route_difficulty.title}}</strong>
          <span class="difficulty-level" [class]=" 'difficulty-level level-' + result.level ">
            {{i18n.texts.pages.rastrox_route_difficulty[result.level]}}
          </span>
        </div>
        @if (result.level !== 'not_assessed') {
          <div class="difficulty-metrics">
            <span>+ {{result.ascentMeters === undefined ? '—' : i18n.elevationToString(result.ascentMeters)}}</span>
            <span>− {{result.descentMeters === undefined ? '—' : i18n.elevationToString(result.descentMeters)}}</span>
            @if (result.ascentPerKm !== undefined) {
              <span>{{result.ascentPerKm | number:'1.0-0'}} m/km {{i18n.texts.pages.rastrox_route_difficulty.ascent_per_km}}</span>
            }
            @if (result.maxUphillGradePercent !== undefined) {
              <span>{{result.maxUphillGradePercent | number:'1.0-1'}}% {{i18n.texts.pages.rastrox_route_difficulty.max_uphill}}</span>
            }
            @if (result.maxDownhillGradePercent !== undefined) {
              <span>{{result.maxDownhillGradePercent | number:'1.0-1'}}% {{i18n.texts.pages.rastrox_route_difficulty.max_downhill}}</span>
            }
          </div>
          @if (result.partial) {
            <p class="difficulty-note">{{i18n.texts.pages.rastrox_route_difficulty.partial_note}}</p>
          }
          <p class="difficulty-note">{{i18n.texts.pages.rastrox_route_difficulty.advisory}}</p>
        } @else {
          <p class="difficulty-note">
            {{i18n.texts.pages.rastrox_route_difficulty[result.explanation]}}
          </p>
        }
      </section>
    }
  `,
  styles: [`
    .rastrox-route-difficulty {
      margin: 12px 0;
      padding: 12px 14px;
      border: 1px solid var(--ion-color-step-150, #dedede);
      border-radius: 12px;
      background: var(--ion-card-background, var(--ion-background-color));
      color: var(--ion-text-color);
    }
    .difficulty-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .difficulty-level { border-radius: 999px; padding: 4px 9px; font-size: 0.82rem; font-weight: 650; }
    .level-easy { background: #e4f3e8; color: #176b35; }
    .level-moderate { background: #fff3d8; color: #8b5700; }
    .level-difficult { background: #ffe6d7; color: #9b3f00; }
    .level-very_difficult { background: #fbe0e2; color: #9b1c2d; }
    .level-not_assessed { background: var(--ion-color-light); color: var(--ion-color-dark); }
    .difficulty-metrics { display: flex; flex-wrap: wrap; gap: 8px 14px; margin-top: 9px; font-size: 0.9rem; }
    .difficulty-note { margin: 8px 0 0; font-size: 0.82rem; color: var(--ion-color-medium); }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RastroxRouteDifficultyComponent {
  @Input() track?: Track;
  @Input() activity?: TrailActivity;

  constructor(public readonly i18n: I18nService) {}

  get assessment(): RouteDifficultyAssessment | undefined {
    if (!this.track || !this.activity) return undefined;
    return evaluateRouteDifficulty(this.activity, {
      distanceMeters: this.track.metadata.distance,
      ascentMeters: this.track.metadata.positiveElevation,
      descentMeters: this.track.metadata.negativeElevation,
      segments: this.track.segments.map(segment => ({
        points: segment.points.map(point => ({
          distanceFromPreviousMeters: point.distanceFromPreviousPoint,
          elevationFromPreviousMeters: point.elevationFromPreviousPoint,
        })),
      })),
    });
  }
}
