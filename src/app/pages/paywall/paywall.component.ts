import { Component, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { PaywallDescriptionComponent } from './components/paywall-description/paywall-description.component';
import { PaywallPaymentComponent, PaymentMethod } from './components/paywall-payment/paywall-payment.component';
import { PaywallFooterComponent } from './components/paywall-footer/paywall-footer.component';
import { PaywallHeaderComponent } from './components/paywall-header/paywall-header.component';

export enum PaywallStep {
  DESCRIPTION = 'description',
  PAYMENT = 'payment'
}

@Component({
  selector: 'app-paywall',
  standalone: true,
  imports: [
    CommonModule,
    PaywallDescriptionComponent,
    PaywallPaymentComponent,
    PaywallFooterComponent,
    PaywallHeaderComponent
  ],
  templateUrl: './paywall.component.html',
  styleUrls: ['./paywall.component.scss']
})
export class PaywallComponent implements OnInit {
  isMobile: boolean = false;
  selectedPaymentMethod: PaymentMethod | null = null;
  currentStep: PaywallStep = PaywallStep.DESCRIPTION;
  
  // Enum para usar en la plantilla
  PaywallStep = PaywallStep;
  
  paymentMethods: PaymentMethod[] = [
    {
      id: 'movistar',
      name: 'Movistar',
      type: 'mobile',
      logo: 'assets/images/operators/movistar.png'
    },
    {
      id: 'digitel',
      name: 'Digitel',
      type: 'mobile',
      logo: 'assets/images/operators/digitel.png'
    },
    {
      id: 'card',
      name: 'Tarjeta',
      type: 'card',
      logo: 'assets/images/payment/credit-cards.png'
    }
  ];
  
  constructor(private router: Router) {}
  
  ngOnInit() {
    this.checkScreenSize();
  }
  
  @HostListener('window:resize')
  checkScreenSize() {
    this.isMobile = window.innerWidth < 768;
    
    // Si cambia a móvil y estaba en la descripción, se mantiene ahí
    if (this.isMobile && this.currentStep === PaywallStep.DESCRIPTION) {
      // Se queda en descripción
    } else if (!this.isMobile) {
      // En web siempre mostramos ambos componentes
      this.currentStep = PaywallStep.DESCRIPTION;
    }
  }
  
  onPaymentMethodSelected(method: PaymentMethod) {
    this.selectedPaymentMethod = method;
  }
  
  onContinue() {
    if (this.isMobile && this.currentStep === PaywallStep.DESCRIPTION) {
      this.currentStep = PaywallStep.PAYMENT;
    } else if (this.selectedPaymentMethod) {
      // Aquí iría la lógica para procesar el pago
      console.log('Procesando pago con:', this.selectedPaymentMethod);
      // Redireccionar después del pago o mostrar confirmación
      // this.router.navigate(['/confirmation']);
    }
  }
  
  onTermsClick() {
    // Abrir modal o navegar a términos y condiciones
    console.log('Mostrando términos y condiciones');
    // Ejemplo: this.router.navigate(['/terms']);
  }
  
  onBackClick() {
    if (this.currentStep === PaywallStep.PAYMENT) {
      this.currentStep = PaywallStep.DESCRIPTION;
    }
  }
  
  onClose() {
    // Navegar a la página anterior o a una página específica
    console.log('Cerrando paywall');
    // this.router.navigate(['/home']);
  }
}
