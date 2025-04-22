import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, TemplateRef, ViewChild, ChangeDetectorRef } from '@angular/core';
import { MatBottomSheet, MatBottomSheetModule, MatBottomSheetConfig } from '@angular/material/bottom-sheet';
import { MatIconModule } from '@angular/material/icon';
import { AppComponent } from '../../../../app.component';
@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatBottomSheetModule
  ],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss', 'footer-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  @ViewChild('modalInfo') modalInfo!: TemplateRef<any>;
  @ViewChild('modalInfoTerm') modalInfoTerm!: TemplateRef<any>;
  private _bottomSheet = inject(MatBottomSheet);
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
  
  openBottomSheet(template: TemplateRef<any>) {
    const config: MatBottomSheetConfig = {
      panelClass: 'custom-bottom-sheet',
      disableClose: false,
      hasBackdrop: true,
      backdropClass: 'bottom-sheet-backdrop',
    };
    this._bottomSheet.open(template, config);
  }

  closeSheet(): void {
    this._bottomSheet.dismiss();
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

