import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, TemplateRef, ViewChild, inject, signal, ChangeDetectorRef } from '@angular/core';
import { MatBottomSheet, MatBottomSheetConfig, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { OperatorsComponent } from '@shared/components/operators/operators.component';
import { AppComponent } from '../../../../app.component';
import { ClevertapService } from '@shared/services/clevertap.service';

@Component({
  selector: 'app-free-trial',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    RouterModule,
    OperatorsComponent,
    MatBottomSheetModule
  ],
  templateUrl: './free-trial.component.html',
  styleUrls: ['./free-trial.component.scss', 'free-trial-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class FreeTrialComponent {
  @ViewChild('modalOperator') modalInfo!: TemplateRef<any>;
  private  bottomSheet = inject(MatBottomSheet);
  clevertapService = inject(ClevertapService);
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  responseTry:any
  public email = signal<string | null>('');
  public phone = signal<string | null>('');
  public role = signal<string | null>('');
  private dialog = inject(MatDialog);
  constructor(
    private appComponent: AppComponent,
    private cdr: ChangeDetectorRef
  ){

    this.appComponent.tryAndBuy$.subscribe((tryAndBuy) => {
      this.responseTry = tryAndBuy;
      // Forzar la detección de cambios después de actualizar el estado
      this.cdr.markForCheck();
    });
    this.email.set(localStorage.getItem('email'));
    this.role.set( localStorage.getItem('role'));
    this.phone.set(localStorage.getItem('phone'));
  }
  openBottomSheet(): void {
    if(this.isMobile){

      this.bottomSheet.open(this.modalInfo);
    }else{
      this.dialog.open(this.modalInfo, {
        width: '606px',
        panelClass: 'full-screen-modal'
      });
    }


  }

  closeSheet(): void {
    this.bottomSheet.dismiss();
  }

  detectDevice() {
    const userAgent = navigator.userAgent;

    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
    this.isTablet = /iPad|Tablet/i.test(userAgent);
    this.isDesktop = !this.isMobile && !this.isTablet;
  }

  ngOnInit(){
    this.detectDevice()
  }

  sendEventClevertapTryAndBuy(){
      const userId= this.phone() ?? this.email()
        const dataClevertap = {
        timestamp: new Date(),
        user_id: userId ?? '',
        device_type: this.clevertapService.detectDevice(),
        user_subscription: this.role() ?? 'guest'
      }
      console.log("Try and buy",dataClevertap)
    
    this.clevertapService.sendEvent("Try And Buy", dataClevertap);
  }

  openOperatorsModal() {
    console.log("isMobile",this.isMobile)
    if (this.isMobile) {
      const config: MatBottomSheetConfig = {
        panelClass: ['custom-bottom-sheet', 'free-trial-bottom-sheet'],
        disableClose: false,
        hasBackdrop: true,
        backdropClass: 'bottom-sheet-backdrop'
      };
      this.bottomSheet.open(OperatorsComponent, config);
    } else {
      this.dialog.open(OperatorsComponent, {
        width: '770px',
        maxWidth: '770px',
        panelClass: 'operators-modal',
        height: '384px',
        maxHeight: '384px',

      });
    }
    this.sendEventClevertapTryAndBuy();
  }
}
