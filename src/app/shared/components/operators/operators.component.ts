import { CommonModule } from '@angular/common';
import { Component, HostListener, inject, OnInit } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {MatDialog, MatDialogModule} from '@angular/material/dialog';
import { MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { Router, RouterModule } from '@angular/router';
import { LocationService } from '../../../shared/services/location.service';
import { ChangeDetectorRef } from '@angular/core';
import { UtilsService } from '@shared/utils/utils.service';

@Component({
  selector: 'app-operators',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule,
  ],
  templateUrl: './operators.component.html',
  styleUrl: './operators.component.scss'
})
export class OperatorsComponent implements OnInit {
  private dialog = inject(MatDialog);
  private bottomSheetRef = inject(MatBottomSheetRef, { optional: true });
  private router = inject(Router);
  private locationService = inject(LocationService);
  private cdr = inject(ChangeDetectorRef);
  private utilsService = inject(UtilsService);
  
  isMobile: boolean = false;

  isVenezuela: boolean = true;
  countryName: string = '';
  
  ngOnInit() {
    this.detectDevice();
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

  @HostListener("window:resize", ["$event"])
  onResize(): void {
    this.detectDevice();
  }

  detectDevice() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile = isMobile;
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
    this.close();
    this.router.navigate(['/premium/operator', operador]);
  }
}
