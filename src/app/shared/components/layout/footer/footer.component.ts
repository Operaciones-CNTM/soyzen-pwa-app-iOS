import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, ChangeDetectorRef } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AppComponent } from '../../../../app.component';
import { TermsModalService } from '../../../services/terms-modal.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule
  ],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss', 'footer-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  private termsModalService = inject(TermsModalService);
  tryandbuy: boolean = false;
  responseTry: any;

  constructor(
    private appComponent: AppComponent,
    private cdr: ChangeDetectorRef
  ) {
    this.appComponent.tryAndBuy$.subscribe((tryAndBuy) => {
      this.responseTry = tryAndBuy;
      this.tryandbuy = tryAndBuy ? tryAndBuy.active : false;
      // Forzar la detección de cambios después de actualizar el estado
      this.cdr.markForCheck();
    });
  }

  openTermsAndConditions() {
    this.termsModalService.openTermsAndConditions({
      panelClass: 'custom-bottom-sheet'
    });
  }

  openTermsAndConditionsTryAndBuy() {
    this.termsModalService.openTermsAndConditionsTryAndBuy({
      panelClass: 'custom-bottom-sheet'
    });
  }

  irweb(red: string) {
    switch (red) {
      case 'facebook':
        window.open(' https://www.facebook.com/p/Soy-Zen-100092244648405/ ', '_blank');
        break;
      case 'instagram':
        window.open('https://www.instagram.com/_soyzen/ ', '_blank');
        break;
      case 'tiktok':
        window.open('https://www.tiktok.com/@_soyzen', '_blank');
        break;
    }
  }
}

