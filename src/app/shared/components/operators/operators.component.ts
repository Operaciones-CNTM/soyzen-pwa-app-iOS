import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, Input, TemplateRef, ViewChild, booleanAttribute, inject, signal, OnInit } from '@angular/core';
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
export class OperatorsComponent implements OnInit {
  private dialog = inject(MatDialog);
  private bottomSheet = inject(MatBottomSheet);
  private bottomSheetRef = inject(MatBottomSheetRef, { optional: true });
  private router = inject(Router);
  private locationService = inject(LocationService);
  private cdr = inject(ChangeDetectorRef);
  
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  isVenezuela: boolean = true;
  countryName: string = '';

  constructor() {
    this.detectDevice();
  }
  
  ngOnInit() {
    this.isVenezuela = this.locationService.isInVenezuela;
    this.countryName = this.locationService.countryName;
    
    this.locationService.isVenezuela$.subscribe(isVE => {
      this.isVenezuela = isVE;
      this.cdr.detectChanges();
    });
    
    this.locationService.countryName$.subscribe(name => {
      this.countryName = name;
      this.cdr.detectChanges();
    });
  }

  detectDevice() {
    const userAgent = navigator.userAgent;
    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
    this.isTablet = /iPad|Tablet/i.test(userAgent);
    this.isDesktop = !this.isMobile && !this.isTablet;
  }

  close() {
    this.dialog.closeAll();
    if (this.bottomSheetRef) {
      this.bottomSheetRef.dismiss();
    }
  }

  redirect(operador: any) {
    if (!this.isVenezuela && this.locationService.isGeoLocationEnabled) {
      this.close();
      return;
    }

    if (this.isMobile) {
      this.close();
      if (operador == 'digitel') {
        this.router.navigate(['/premium/operator', operador]);
      } else {
        console.log('redirigiendo a movistar');
        window.open("https://wap.alamano.com/sbk/lwp.html?s=1166", "_blank");
        this.router.navigateByUrl('auth/login');
      }
    } else {
      if (operador == 'digitel') {
        this.close();
        this.router.navigate(['/premium/operator', operador]);
      } else {
        console.log('redirigiendo a movistar');
        window.open("https://wap.alamano.com/sbk/lwp.html?s=1166", "_blank");
        this.router.navigateByUrl('auth/login');
      }
    }
  }
}
