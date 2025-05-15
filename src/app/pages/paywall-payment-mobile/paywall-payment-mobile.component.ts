import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { PaywallHeaderComponent } from '../paywall/components/paywall-header/paywall-header.component';
import { PaywallPaymentComponent, PaymentMethod } from '../paywall/components/paywall-payment/paywall-payment.component';
import { PaywallFooterComponent } from '../paywall/components/paywall-footer/paywall-footer.component';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { TerminosCondicionesGlobalComponent } from '../../shared/components/terminos-condiciones-global/terminos-condiciones-global.component';
import { PaywallStep } from '../paywall/paywall.component';
import { PaywallPlansSheetComponent } from './paywall-plans-sheet/paywall-plans-sheet.component';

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
  isMobile: boolean = true;
  selectedPaymentMethod: PaymentMethod | null = null;
  selectedPlan: any = null;
  
  // Enum para usar en la plantilla
  PaywallStep = PaywallStep;
  currentStep: PaywallStep = PaywallStep.PAYMENT;
  
  paymentMethods: PaymentMethod[] = [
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
  ];

  constructor(
    private router: Router,
    private bottomSheet: MatBottomSheet
  ) {}

  ngOnInit(): void {
    // Recuperar el plan seleccionado del localStorage
    const planData = localStorage.getItem('selectedPlan');
    if (planData) {
      this.selectedPlan = JSON.parse(planData);
    }
  }

  onPaymentMethodSelected(method: PaymentMethod): void {
    this.selectedPaymentMethod = method;
  }

  onContinue(): void {
    if (this.selectedPaymentMethod) {
      // Redirección según el operador móvil seleccionado
      if (this.selectedPaymentMethod.type === 'mobile') {
        if (this.selectedPaymentMethod.id === 'digitel') {
          this.router.navigate(['/premium/operator/digitel']);
        } else if (this.selectedPaymentMethod.id === 'movistar') {
          this.router.navigate(['/premium/operator/movistar']);
        }
      } else if (this.selectedPaymentMethod.id === 'card') {
        // Abrir el bottom sheet para seleccionar plan
        this.openPlansSheet();
      }
    }
  }

  openPlansSheet(): void {
    const bottomSheetRef = this.bottomSheet.open(PaywallPlansSheetComponent, {
      data: { paymentMethod: this.selectedPaymentMethod },
      panelClass: 'custom-bottom-sheet',
      hasBackdrop: true,
      disableClose: false,
      autoFocus: false
    });
    
    bottomSheetRef.afterDismissed().subscribe(result => {
      if (result) {
        // El usuario seleccionó un plan y continuó
        this.selectedPlan = result;
      }
    });
  }

  onBackClick(): void {
    // Volver a la página anterior (planes)
    this.router.navigate(['/paywall']);
  }

  onClose(): void {
    // Navegar a la página de inicio
    this.router.navigate(['/home']);
  }
  
  onTermsClick(): void {
    // Abrir el componente de términos y condiciones como bottom sheet
    this.bottomSheet.open(TerminosCondicionesGlobalComponent, {
      panelClass: 'custom-bottom-sheet',
      hasBackdrop: true,
      disableClose: false
    });
  }
}

