import { Component, OnInit, signal, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatIconModule } from '@angular/material/icon';
import { PaywallHeaderComponent } from '../paywall/components/paywall-header/paywall-header.component';
import { PaywallFooterComponent } from '../paywall/components/paywall-footer/paywall-footer.component';
import { PaywallPaymentComponent, PaymentMethod } from '../paywall/components/paywall-payment/paywall-payment.component';
import { PaywallPlansInternationalComponent } from '../paywall/components/paywall-plans-international/paywall-plans-international.component';
import { PaywallHowItWorksModalComponent } from '../paywall/components/paywall-how-it-works-modal/paywall-how-it-works-modal.component';
import { ModalService } from '@shared/services/modal.service';
import { UtilsService } from '@shared/utils/utils.service';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { ConfigGlobalDto } from '@shared/interfaces/config-global.interface';
import { PAYMENT_CARD } from '@shared/constants/paywall.const';

@Component({
  selector: 'app-paywall-payment-international',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatSnackBarModule,
    PaywallHeaderComponent,
    PaywallFooterComponent,
    PaywallPaymentComponent,
    PaywallPlansInternationalComponent
  ],
  templateUrl: './paywall-payment-international.component.html',
  styleUrls: ['./paywall-payment-international.component.scss']
})
export class PaywallPaymentInternationalComponent implements OnInit {
  isMobile = signal(false);
  selectedPlan = signal<any>(null);
  selectedPaymentMethod = signal<PaymentMethod | null>(null);
  isLoading = signal(false);
  isUserLoggedIn = signal(false);
  tryAndBuy = signal<ConfigGlobalDto | undefined | null>(null);
  showAllBenefits = signal(false);

  paymentMethods = signal<PaymentMethod[]>([PAYMENT_CARD]);
  
  private _snackBar = inject(MatSnackBar);
  private router = inject(Router);
  private modalService = inject(ModalService);
  private utilsService = inject(UtilsService);
  private tryAndBuyService = inject(TryAndBuyService);
  
  ngOnInit() {
    this.updateDeviceInfo();
    this.loadSavedData();
    this.checkLoginStatus();
    this.loadTryAndBuy();
  }

  private loadTryAndBuy(): void {
    const current = this.tryAndBuyService.getCurrentState();
    if (current) {
      this.tryAndBuy.set(current);
      return;
    }
    this.tryAndBuyService.getTryAndBuyConfig().subscribe((tb) => {
      this.tryAndBuy.set(tb);
    });
  }
  
  @HostListener('window:resize', ['$event'])
  onResize() {
    this.updateDeviceInfo();
  }
  
  private updateDeviceInfo() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }
  
  loadSavedData() {
    const planData = localStorage.getItem('selectedPlan');
    
    if (planData) {
      this.selectedPlan.set(JSON.parse(planData));
    }
  }
  
  checkLoginStatus() {
    const token = localStorage.getItem('token');
    this.isUserLoggedIn.set(!!token);
  }
  
  onPaymentMethodSelected(method: PaymentMethod) {
    this.selectedPaymentMethod.set(method);
  }

  onPlanSelected(plan: any) {
    this.selectedPlan.set(plan);
  }
  
  showSnackBar(message: string, panelClass: string) {
    this._snackBar.open(message, 'Cerrar', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: [panelClass]
    });
  }
  
  onContinue() {
    if (!this.selectedPaymentMethod()) {
      this.showSnackBar('Por favor selecciona un método de pago', 'snack-red snack-bottom');
      return;
    }
    
    if (!this.selectedPlan()) {
      this.showSnackBar('No se ha seleccionado un plan', 'snack-red snack-bottom');
      return;
    }
    
    this.isLoading.set(true);
    
    localStorage.setItem('selectedPaymentMethod', JSON.stringify(this.selectedPaymentMethod()));
    
    setTimeout(() => {
      this.isLoading.set(false);
      this.router.navigate(['/paywall-register']);
    }, 1000);
  }
  
  onBackClick() {
    this.router.navigate(['/paywall']);
  }
  
  onClose() {
    this.router.navigate(['/home']);
  }
  
  onTermsClick() {
    this.modalService.openTermsAndConditions({
      panelClass: 'custom-bottom-sheet'
    });
  }

  get trialDaysText(): string {
    return this.tryAndBuy()?.active ? `${this.tryAndBuy()?.days ?? 0}` : "x";
  }

  get isTryAndBuyActive(): boolean {
    return !!this.tryAndBuy()?.active;
  }

  get shouldShowReadMore(): boolean {
    return !this.showAllBenefits();
  }

  get shouldShowHowItWorksAfterExpand(): boolean {
    return this.isTryAndBuyActive && this.showAllBenefits();
  }

  onReadMoreClick(): void {
    if (!this.showAllBenefits()) {
      this.showAllBenefits.set(true);
      return;
    }
    if (this.isTryAndBuyActive) {
      this.openHowItWorksModal();
    }
  }

  private openHowItWorksModal(): void {
    this.modalService.openCustomModal(PaywallHowItWorksModalComponent, {
      width: this.isMobile() ? "343px" : "406px",
      maxWidth: "95vw",
      height: this.isMobile() ? "auto" : "429px",
      panelClass: "how-it-works-modal-dialog",
      data: {
        tryAndBuy: this.tryAndBuy(),
      },
    });
  }
}
