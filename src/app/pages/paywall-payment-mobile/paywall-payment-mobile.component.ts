import { Component, OnInit, signal, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { PaywallHeaderComponent } from '../paywall/components/paywall-header/paywall-header.component';
import { PaywallFooterComponent } from '../paywall/components/paywall-footer/paywall-footer.component';
import { PaywallPaymentComponent, PaymentMethod } from '../paywall/components/paywall-payment/paywall-payment.component';
import { PaywallPlansSheetComponent } from './paywall-plans-sheet/paywall-plans-sheet.component';
import { PaywallStep } from '../paywall/paywall.component';
import { UtilsService } from '@shared/utils/utils.service';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { ConfigGlobalDto } from '@shared/interfaces/config-global.interface';
import { ModalService } from '@shared/services/modal.service';

@Component({
  selector: 'app-paywall-payment-mobile',
  standalone: true,
  imports: [
    CommonModule,
    PaywallHeaderComponent,
    PaywallPaymentComponent,
    PaywallFooterComponent,
    MatBottomSheetModule
  ],
  templateUrl: './paywall-payment-mobile.component.html',
  styleUrls: ['./paywall-payment-mobile.component.scss']
})
export class PaywallPaymentMobileComponent implements OnInit {
  isMobile = signal(true);
  selectedPaymentMethod = signal<PaymentMethod | null>(null);
  selectedPlan = signal<any>(null);
  tryAndBuy = signal<ConfigGlobalDto | undefined | null>(null);
  
  // Enum para usar en la plantilla
  PaywallStep = PaywallStep;
  currentStep = signal<PaywallStep>(PaywallStep.PAYMENT);
  
  paymentMethods = signal<PaymentMethod[]>([
    {
      id: 'movistar',
      name: 'Movistar',
      type: 'mobile',
      logo: 'assets/images/logo-movistarPaywall.svg'
    },
    {
      id: 'digitel',
      name: 'Digitel',
      type: 'mobile',
      logo: 'assets/images/logo-digitelPaywall.svg'
    },
    {
      id: 'card',
      name: 'Tarjeta',
      type: 'card',
      logo: 'assets/images/logos-tdc.svg'
    }
  ]);

  // Servicios inyectados
  private router = inject(Router);
  private modalService = inject(ModalService);
  private utilsService = inject(UtilsService);
  private tryAndBuyService = inject(TryAndBuyService);

  constructor() {
    this.tryAndBuyService.tryAndBuy$.subscribe((tryAndBuy) => {
      this.tryAndBuy.set(tryAndBuy);
    });
  }

   @HostListener("window:resize", ["$event"])
    onResize() {
      const [isMobile] = this.utilsService.detectDevice();
      this.isMobile.set(isMobile);
  
      if (!this.isMobile()) {
        this.router.navigate(['/paywall']);
      }
    }

  ngOnInit(): void {
    // Recuperar el plan seleccionado del localStorage
    const planData = localStorage.getItem('selectedPlan');
    if (planData) {
      this.selectedPlan.set(JSON.parse(planData));
    }
  }

  onPaymentMethodSelected(method: PaymentMethod): void {
    this.selectedPaymentMethod.set(method);
  }

  onContinue(): void {
    const selectedPaymentMethod = this.selectedPaymentMethod();
    if (selectedPaymentMethod) {
      // Redirección según el operador móvil seleccionado
      if (selectedPaymentMethod.type === 'mobile') {
        if (selectedPaymentMethod.id === 'digitel') {
          this.router.navigate(['/premium/operator/digitel']);
        } else if (selectedPaymentMethod.id === 'movistar') {
          this.router.navigate(['/premium/operator/movistar']);
        }
      } else if (selectedPaymentMethod.id === 'card') {
        // Abrir el bottom sheet para seleccionar plan
        this.openPlansSheet();
      }
    }
  }

  openPlansSheet(): void {
    const bottomSheetRef = this.modalService.openBottomSheet(PaywallPlansSheetComponent, {
      data: { paymentMethod: this.selectedPaymentMethod() },
      panelClass: 'custom-bottom-sheet',
      hasBackdrop: true,
      disableClose: false
    });
    
    bottomSheetRef.afterDismissed().subscribe((result: any) => {
      if (result) {
        // El usuario seleccionó un plan y continuó
        this.selectedPlan.set(result);
      }
    });
  }

  onBackClick(): void {
    if(this.tryAndBuy()?.active){
      this.router.navigate(['/auth/free-trial']);
    } else {
      // Volver a la página anterior (planes)
      this.router.navigate(['/paywall']);
    }
  }

  onClose(): void {
    // Navegar a la página de inicio
    this.router.navigate(['/home']);
  }
  
  onTermsClick(): void {
    this.modalService.openTermsAndConditions({
      panelClass: 'custom-bottom-sheet'
    });
  }
}

