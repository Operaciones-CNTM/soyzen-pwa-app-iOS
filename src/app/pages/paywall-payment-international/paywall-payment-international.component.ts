import { Component, OnInit, signal, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { PaywallHeaderComponent } from '../paywall/components/paywall-header/paywall-header.component';
import { PaywallFooterComponent } from '../paywall/components/paywall-footer/paywall-footer.component';
import { PaywallPaymentComponent, PaymentMethod } from '../paywall/components/paywall-payment/paywall-payment.component';
import { ModalService } from '@shared/services/modal.service';
import { UtilsService } from '@shared/utils/utils.service';

@Component({
  selector: 'app-paywall-payment-international',
  standalone: true,
  imports: [
    CommonModule,
    MatSnackBarModule,
    PaywallHeaderComponent,
    PaywallFooterComponent,
    PaywallPaymentComponent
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
  
  paymentMethods = signal<PaymentMethod[]>([
    {
      id: 'card',
      name: 'Tarjeta',
      type: 'card',
      logo: 'assets/images/logos-tdc.svg'
    }
  ]);
  
  private _snackBar = inject(MatSnackBar);
  private router = inject(Router);
  private modalService = inject(ModalService);
  private utilsService = inject(UtilsService);
  
  ngOnInit() {
    this.updateDeviceInfo();
    this.loadSavedData();
    this.checkLoginStatus();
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
}
