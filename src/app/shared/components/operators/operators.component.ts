import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, Input, TemplateRef, ViewChild, booleanAttribute, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {MatDialog, MatDialogModule} from '@angular/material/dialog';
import { MatBottomSheet, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { Router, RouterModule } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { TermCondictionsComponent } from '../term-condictions/term-condictions.component';
import { LocationService } from '../../../shared/services/location.service';
import { ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-operators',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule,
    TermCondictionsComponent
  
  ],
  templateUrl: './operators.component.html',
  styleUrl: './operators.component.scss'
})
export class OperatorsComponent {
  private dialog = inject(MatDialog);
  private bottomSheet = inject(MatBottomSheet);
  private bottomSheetRef = inject(MatBottomSheetRef, { optional: true });
  private router = inject(Router);
  private locationService = inject(LocationService);
  private cdr = inject(ChangeDetectorRef);
  
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  isVenezuela: boolean = false;
  countryName: string = '';

  constructor() {
    this.detectDevice();
    this.checkLocation();
  }

  detectDevice() {
    const userAgent = navigator.userAgent;
    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
    this.isTablet = /iPad|Tablet/i.test(userAgent);
    this.isDesktop = !this.isMobile && !this.isTablet;
  }

  private checkLocation(): void {
    this.locationService.getIpInfo().subscribe({
      next: (response) => {
        this.isVenezuela = response.country_code === 'VE';
        this.countryName = response.country_name;
        this.cdr.detectChanges();
      },
      error: () => {
        this.isVenezuela = false;
        this.countryName = 'No detectado';
        this.cdr.detectChanges();
      }
    });
  }

  close() {
    this.dialog.closeAll();
    if (this.bottomSheetRef) {
      this.bottomSheetRef.dismiss();
    }
  }

  redirect(operador: any) {
    if (!this.isVenezuela) {
      this.close();
      return;
    }

    if (this.isMobile) {
      this.close();
      this.router.navigate(['/premium/operator', operador]);
    } else {
      if (operador == 'digitel') {
        this.close();
        this.router.navigate(['/premium/operator', operador]);
      } else {
        window.open("https://wap.alamano.com/sbk/lwp.html?s=1166", "_blank");
        this.router.navigateByUrl('auth/login');
      }
    }
  }
}
