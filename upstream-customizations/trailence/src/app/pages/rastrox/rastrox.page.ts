import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButton, IonCard, IonCardContent, IonCardHeader, IonCardTitle, IonCol, IonContent,
  IonGrid, IonIcon, IonRow, IonText,
} from '@ionic/angular';
import { HeaderComponent } from '@trailence/components/header/header.component';

@Component({
  selector: 'app-rastrox-hub',
  templateUrl: './rastrox-hub.page.html',
  styleUrl: './rastrox-hub.page.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    HeaderComponent, IonContent, IonGrid, IonRow, IonCol,
    IonCard, IonCardHeader, IonCardTitle, IonCardContent,
    IonButton, IonIcon, IonText,
  ],
})
export class RastroxHubPage {
  constructor(private readonly router: Router) {}

  go(path: string): void {
    void this.router.navigateByUrl(path);
  }
}
