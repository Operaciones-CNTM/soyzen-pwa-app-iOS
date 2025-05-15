import { Component, OnInit, HostListener, ViewChild, TemplateRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { PaywallDescriptionComponent } from './components/paywall-description/paywall-description.component';
import { PaywallPaymentComponent, PaymentMethod } from './components/paywall-payment/paywall-payment.component';
import { PaywallFooterComponent } from './components/paywall-footer/paywall-footer.component';
import { PaywallHeaderComponent } from './components/paywall-header/paywall-header.component';
import { PaywallPlansComponent, Plan } from './components/paywall-plans/paywall-plans.component';
import { PaywallPlansModalComponent } from './components/paywall-plans-modal/paywall-plans-modal.component';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { TerminosCondicionesGlobalComponent } from '../../shared/components/terminos-condiciones-global/terminos-condiciones-global.component';

export enum PaywallStep {
  DESCRIPTION = 'description',
  PLANS = 'plans',
  PAYMENT = 'payment',
  REGISTER = 'register'
}

@Component({
  selector: 'app-paywall',
  standalone: true,
  imports: [
    CommonModule,
    PaywallDescriptionComponent,
    PaywallPaymentComponent,
    PaywallFooterComponent,
    PaywallHeaderComponent,
    PaywallPlansComponent,
    PaywallPlansModalComponent,
    MatDialogModule,
    MatBottomSheetModule
  ],
  templateUrl: './paywall.component.html',
  styleUrls: ['./paywall.component.scss']
})
export class PaywallComponent implements OnInit {
  isMobile: boolean = false;
  selectedPaymentMethod: PaymentMethod | null = null;
  selectedPlan: Plan | null = null;
  currentStep: PaywallStep = PaywallStep.DESCRIPTION;
  userData: any = null;
  
  @ViewChild('modalTerminos') modalTerminos!: TemplateRef<any>;
  
  // Enum para usar en la plantilla
  PaywallStep = PaywallStep;
  
  // Planes disponibles
  plans: Plan[] = [
    {
      id: 'monthly',
      type: 'monthly',
      title: 'Plan Mensual',
      price: 4.99,
      trial: {
        days: 7,
        isFree: true
      },
      isSelected: true
    },
    {
      id: 'quarterly',
      type: 'quarterly',
      title: 'Plan Trimestral',
      price: 10.99,
      pricePerMonth: 3.66,
      discount: '26%'
    },
    {
      id: 'annual',
      type: 'annual',
      title: 'Plan Anual',
      price: 29.99,
      pricePerMonth: 2.50,
      discount: '49%'
    }
  ];
  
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
    private dialog: MatDialog,
    private bottomSheet: MatBottomSheet
  ) {}
  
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

  onPlanSelected(plan: Plan) {
    this.selectedPlan = plan;
  }
  
  onRegisterComplete(userData: any) {
    this.userData = userData;
    this.processPurchase();
  }
  
  onContinue() {
    if (this.isMobile) {
      if (this.currentStep === PaywallStep.DESCRIPTION) {
        // En móvil, al hacer clic en "Continuar" desde la descripción, 
        // navegamos directamente a la página de métodos de pago
        this.router.navigate(['/paywall-payment-mobile']);
      } else if (this.currentStep === PaywallStep.PLANS && this.selectedPlan) {
        // En móvil, al hacer clic en "Continuar" desde la selección de planes,
        // guardamos el plan seleccionado y navegamos a la nueva página de métodos de pago
        localStorage.setItem('selectedPlan', JSON.stringify(this.selectedPlan));
        this.router.navigate(['/paywall-payment-mobile']);
      } else if (this.currentStep === PaywallStep.PAYMENT && this.selectedPaymentMethod) {
        // Este bloque ya no se utilizará porque ahora navegamos a otra página
        // pero lo dejamos por compatibilidad
        if (this.selectedPaymentMethod.type === 'mobile') {
          if (this.selectedPaymentMethod.id === 'digitel') {
            this.router.navigate(['/premium/operator/digitel']);
          } else if (this.selectedPaymentMethod.id === 'movistar') {
            this.router.navigate(['/premium/operator/movistar']);
          }
        } else {
          this.navigateToRegister();
        }
      }
    } else {
      // En versión web
      if (this.selectedPaymentMethod) {
        // Redirección según el operador móvil seleccionado
        if (this.selectedPaymentMethod.type === 'mobile') {
          if (this.selectedPaymentMethod.id === 'digitel') {
            this.router.navigate(['/premium/operator/digitel']);
          } else if (this.selectedPaymentMethod.id === 'movistar') {
            this.router.navigate(['/premium/operator/movistar']);
          }
        } 
        // Solo abrir el modal de planes si el método de pago es tarjeta
        else if (this.selectedPaymentMethod.type === 'card') {
          this.openPlansModal();
        } else {
          // Para otros métodos de pago, navegar al registro con plan por defecto
          this.navigateToRegister();
        }
      }
    }
  }

  navigateToRegister() {
    // Guardar los datos seleccionados en localStorage para accederlos en la página de registro
    if (this.selectedPlan) {
      localStorage.setItem('selectedPlan', JSON.stringify(this.selectedPlan));
    } else {
      // Si no hay un plan seleccionado, usar el plan mensual por defecto
      const defaultPlan = this.plans?.[0] || {
        id: 'monthly',
        type: 'monthly',
        title: 'Plan Mensual',
        price: 4.99
      };
      localStorage.setItem('selectedPlan', JSON.stringify(defaultPlan));
    }
    
    if (this.selectedPaymentMethod) {
      localStorage.setItem('selectedPaymentMethod', JSON.stringify(this.selectedPaymentMethod));
    }
    
    // Navegar a la página de registro
    this.router.navigate(['/paywall-register']);
  }

  openPlansModal() {
    const dialogRef = this.dialog.open(PaywallPlansModalComponent, {
      width: '770px',
      maxWidth: '95vw',
      height: '456px',
      panelClass: 'plans-modal-dialog',
      data: {
        selectedPlan: this.selectedPlan,
        paymentMethod: this.selectedPaymentMethod
      }
    });

    dialogRef.afterClosed().subscribe(() => {
      // No hacemos nada aquí, la navegación se maneja en el modal
    });
  }

  processPurchase() {
    // Aquí iría la lógica para procesar el pago con los datos del usuario
    console.log('Procesando pago con:', this.selectedPaymentMethod);
    console.log('Plan seleccionado:', this.selectedPlan);
    console.log('Datos de usuario:', this.userData);
    
    // Redireccionar después del pago o mostrar confirmación
    // this.router.navigate(['/confirmation']);
  }
  
  onTermsClick() {
    // Abrir el componente de términos y condiciones como bottom sheet
    this.bottomSheet.open(TerminosCondicionesGlobalComponent, {
      panelClass: 'custom-bottom-sheet',
      hasBackdrop: true,
      disableClose: false
    });
  }
  
  closeSheet() {
    this.bottomSheet.dismiss();
  }
  
  onBackClick() {
    if (this.currentStep === PaywallStep.PAYMENT) {
      this.currentStep = PaywallStep.PLANS;
    } else if (this.currentStep === PaywallStep.PLANS) {
      this.currentStep = PaywallStep.DESCRIPTION;
    }
  }
  
  onClose() {
    // Navegar a la página anterior o a una página específica
    console.log('Cerrando paywall');
    // this.router.navigate(['/home']);
  }
}
