import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonIcon } from '@ionic/angular';
import { HeaderComponent } from '@trailence/components/header/header.component';

@Component({
  selector: 'app-rastrox-hub',
  templateUrl: './rastrox.page.html',
  styleUrl: './rastrox.page.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [HeaderComponent, IonContent, IonIcon],
})
export class RastroxHubPage {
  constructor(private readonly router: Router) {}

  go(path: string): void {
    void this.router.navigateByUrl(path);
  }
}
