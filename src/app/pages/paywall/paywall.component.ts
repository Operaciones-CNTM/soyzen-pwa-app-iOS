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
  
  @ViewChild('modalTerminos') modalTerminos!: TemplateRef<any>;
  
  // Enum para usar en la plantilla
  PaywallStep = PaywallStep;
  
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
  
  onContinue() {
    if (this.isMobile) {
      if (this.currentStep === PaywallStep.DESCRIPTION) {
        this.currentStep = PaywallStep.PLANS;
      } else if (this.currentStep === PaywallStep.PLANS && this.selectedPlan) {
        this.currentStep = PaywallStep.PAYMENT;
      } else if (this.currentStep === PaywallStep.PAYMENT && this.selectedPaymentMethod) {
        this.processPurchase();
      }
    } else {
      // En versión web
      if (this.selectedPaymentMethod) {
        // Solo abrir el modal de planes si el método de pago es tarjeta
        if (this.selectedPaymentMethod.type === 'card') {
          this.openPlansModal();
        } else {
          // Para otros métodos de pago, procesar directamente con plan por defecto
          this.processPurchase();
        }
      }
    }
  }

  openPlansModal() {
    const dialogRef = this.dialog.open(PaywallPlansModalComponent, {
      width: '770px',
      maxWidth: '95vw',
      height: '456px',
      panelClass: 'plans-modal-dialog',
      data: {
        selectedPlan: this.selectedPlan
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.selectedPlan = result;
        if (this.selectedPlan && this.selectedPaymentMethod) {
          this.processPurchase();
        }
      }
    });
  }

  processPurchase() {
    // Aquí iría la lógica para procesar el pago
    console.log('Procesando pago con:', this.selectedPaymentMethod);
    console.log('Plan seleccionado:', this.selectedPlan);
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
