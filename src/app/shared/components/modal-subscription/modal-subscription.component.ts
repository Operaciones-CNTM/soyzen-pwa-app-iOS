import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, Inject, Input, TemplateRef, ViewChild, booleanAttribute, inject, signal, ChangeDetectorRef } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {MatDialog, MatDialogModule} from '@angular/material/dialog';
import { Router, RouterModule } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { AppComponent } from '../../../app.component';
import { ClevertapService } from '@shared/services/clevertap.service';
import { MatBottomSheet, MatBottomSheetConfig, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { OperatorsComponent } from '@shared/components/operators/operators.component';

@Component({
  selector: 'app-modal-subscription',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule,
    MatBottomSheetModule,
    OperatorsComponent
  ],
  templateUrl: './modal-subscription.component.html',
  styleUrl: './modal-subscription.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})

export class ModalSubscriptionComponent {
  @Input() redirectToHome: boolean = false;
  tryandbuy: boolean = false;
  responseTry: any = null;
  public email = signal<string | null>('');
  public phone = signal<string | null>('');
  public role = signal<string | null>('');
  private dialog = inject(MatDialog);
  private router = inject(Router);
  private bottomSheet = inject(MatBottomSheet);
  clevertapService = inject(ClevertapService);
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  
  constructor(
    private appComponent: AppComponent,
    private cdr: ChangeDetectorRef
  ){
    this.appComponent.tryAndBuy$.subscribe((tryAndBuy) => {
      this.responseTry = tryAndBuy;
      this.tryandbuy = tryAndBuy ? tryAndBuy.active : false;
      this.cdr.markForCheck();
    });
    
    this.email.set(localStorage.getItem('email'));
    this.role.set(localStorage.getItem('role'));
    this.phone.set(localStorage.getItem('phone'));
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
  
  goSubscription(){
    // this.sendEventClevertapTryAndBuy();
    window.location.href = '/auth/free-trial';
  }
  
  sendEventClevertapTryAndBuy(){
    if (this.tryandbuy) {
      const userId= this.phone() ?? this.email()
        const dataClevertap = {
        timestamp: new Date(),
        user_id: userId ?? '',
        device_type: this.clevertapService.detectDevice(),
        user_subscription: this.role() ?? 'guest'
      }
      console.log("Try and buy",dataClevertap);
      this.clevertapService.sendEvent("Try And Buy", dataClevertap);
    }
  }
  
  close(){
    if(this.dialog.openDialogs.length > 0){
      this.dialog.closeAll();
    }
    
    if(this.redirectToHome){
      this.router.navigate(['/home']);
    }
  }
  
  openOperatorsModal() {
    if (this.isMobile) {
      this.dialog.closeAll();
      
      const config: MatBottomSheetConfig = {
        panelClass: ['custom-bottom-sheet', 'operators-sheet'],
        disableClose: false,
        hasBackdrop: true,
        backdropClass: 'bottom-sheet-backdrop',
      };
      document.body.classList.add('bottom-sheet-open');
      const bottomSheetRef = this.bottomSheet.open(OperatorsComponent, config);
      bottomSheetRef.afterDismissed().subscribe(() => {
        document.body.classList.remove('bottom-sheet-open');
      });
    } else {
      this.dialog.closeAll();
      
      this.dialog.open(OperatorsComponent, {
        width: '770px',
        maxWidth: '770px',
        height: '384px',
        maxHeight: '384px',
        panelClass: 'operators-modal'
      });
    }
  }
}
