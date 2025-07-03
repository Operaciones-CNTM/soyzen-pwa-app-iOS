import { Component, OnInit, HostListener, ViewChild, TemplateRef, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { PaywallDescriptionComponent } from './components/paywall-description/paywall-description.component';
import { PaywallPaymentComponent, PaymentMethod } from './components/paywall-payment/paywall-payment.component';
import { PaywallFooterComponent } from './components/paywall-footer/paywall-footer.component';
import { PaywallHeaderComponent } from './components/paywall-header/paywall-header.component';
import { PaywallPlansComponent, Plan } from './components/paywall-plans/paywall-plans.component';
import { PaywallPlansModalComponent } from './components/paywall-plans-modal/paywall-plans-modal.component';
import { PaywallPlansInternationalComponent } from './components/paywall-plans-international/paywall-plans-international.component';
import { PaywallPlansSheetComponent } from '../paywall-payment-mobile/paywall-plans-sheet/paywall-plans-sheet.component';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { TerminosCondicionesGlobalComponent } from '../../shared/components/terminos-condiciones-global/terminos-condiciones-global.component';
import { LocationService } from '../../shared/services/location.service';
import { Subscription } from 'rxjs';
import { PaymentService } from '@shared/services/payment.service';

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
    PaywallPlansInternationalComponent,
    PaywallPlansSheetComponent,
    MatDialogModule,
    MatBottomSheetModule
  ],
  templateUrl: './paywall.component.html',
  styleUrls: ['./paywall.component.scss']
})
export class PaywallComponent implements OnInit, OnDestroy {
  isMobile: boolean = false;
  selectedPaymentMethod: PaymentMethod | null = null;
  selectedPlan: Plan | null = null;
  currentStep: PaywallStep = PaywallStep.DESCRIPTION;
  userData: any = null;
  isVenezuela: boolean = true;
  isLocationReady: boolean = false;
  private subscriptions: Subscription = new Subscription();
  
  @ViewChild('modalTerminos') modalTerminos!: TemplateRef<any>;
  private paymentService = inject(PaymentService);
  // Enum para usar en la plantilla
  PaywallStep = PaywallStep;
  tes: any[] = [];
  // Planes disponibles
  plans: Plan[] = [
    // 1. Plan Anual (primero)
    {
      id: 'annual',
      type: 'annual',
      title: 'Plan Anual',
      price: 29.99,
      pricePerMonth: 2.50,
      discount: '49%'
    },
    // 2. Plan Trimestral (segundo) - SELECCIONADO POR DEFECTO
    {
      id: 'quarterly',
      type: 'quarterly',
      title: 'Plan Trimestral',
      price: 10.99,
      pricePerMonth: 3.66,
      discount: '26%',
      isSelected: true
    },
    // 3. Plan Mensual (tercero)
    {
      id: 'monthly',
      type: 'monthly',
      title: 'Plan Mensual',
      price: 4.99,
      trial: {
        days: 7,
        isFree: true
      }
    }
  ];

  plansInternational: Plan[] = [
    // 1. Plan Anual (primero)
    {
      id: 'annual',
      type: 'annual',
      title: 'Plan Anual',
      price: 29.99,
      pricePerMonth: 2.50,
      discount: '49%'
    },
    // 2. Plan Trimestral (segundo) - SELECCIONADO POR DEFECTO
    {
      id: 'quarterly',
      type: 'quarterly',
      title: 'Plan Trimestral',
      price: 10.99,
      pricePerMonth: 3.66,
      discount: '26%',
      isSelected: true
    },
    // 3. Plan Mensual (tercero)
    {
      id: 'monthly',
      type: 'monthly',
      title: 'Plan Mensual',
      price: 4.99,
      trial: {
        days: 7,
        isFree: true
      }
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
    private bottomSheet: MatBottomSheet,
    private locationService: LocationService
  ) {}
  
  ngOnInit() {
    this.checkScreenSize();
    
    // Inicializar con el valor actual del servicio de ubicación
    this.isVenezuela = this.locationService.isInVenezuela;
    console.log('Valor inicial de ubicación:', this.isVenezuela ? 'Venezuela' : 'Internacional');
    
    // Mostrar spinner durante un tiempo fijo para evitar parpadeos
    setTimeout(() => {
      // Suscribirse a los cambios de ubicación
      const locationSub = this.locationService.isVenezuela$.subscribe(isVE => {
        console.log('Actualización de ubicación:', isVE ? 'Venezuela' : 'Internacional');
        this.isVenezuela = isVE;
        // Marcar como listo después de recibir la primera actualización
        if (!this.isLocationReady) {
          this.isLocationReady = true;
        }
      });
      
      this.subscriptions.add(locationSub);
      
      // Si después de 3 segundos aún no está listo, mostrar el contenido de todos modos
      setTimeout(() => {
        if (!this.isLocationReady) {
          console.warn('Timeout esperando ubicación, usando valor por defecto');
          this.isLocationReady = true;
        }
      }, 3000);
    }, 500); // Delay inicial para evitar parpadeos
    this.loadStripeProducts();
    // Forzar una actualización de la ubicación
    this.locationService.refreshLocation();
  }
  
  ngOnDestroy() {
    this.subscriptions.unsubscribe();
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
        // En móvil, al hacer clic en "Continuar" desde la descripción
        if (this.isVenezuela) {
          // Si está en Venezuela, ir a la página de pago móvil
          this.router.navigate(['/paywall-payment-mobile']);
        } else {
          // Si no está en Venezuela, abrir el bottom sheet de planes
          this.openPlansSheet();
        }
      } else if (this.currentStep === PaywallStep.PLANS && this.selectedPlan) {
        // En móvil, al hacer clic en "Continuar" desde la selección de planes,
        // guardamos el plan seleccionado y navegamos a la página correspondiente
        localStorage.setItem('selectedPlan', JSON.stringify(this.selectedPlan));
        
        if (this.isVenezuela) {
          this.router.navigate(['/paywall-payment-mobile']);
        } else {
          // Si no está en Venezuela, navegar a la página de pago internacional
          this.router.navigate(['/paywall-payment-international']);
        }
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
      if (this.isVenezuela) {
        // Si está en Venezuela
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
      } else {
        // Si no está en Venezuela y ha seleccionado un plan
        if (this.selectedPlan) {
          localStorage.setItem('selectedPlan', JSON.stringify(this.selectedPlan));
          // Navegar a la página de pago internacional
          this.router.navigate(['/paywall-payment-international']);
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

    dialogRef.afterClosed().subscribe(result => {
      // Cuando se cierre el modal, si se seleccionó un plan, navegar a la página de pago internacional
      const planData = localStorage.getItem('selectedPlan');
      if (planData && !this.isVenezuela) {
        this.router.navigate(['/paywall-payment-international']);
      }
    });
  }
  
  openPlansSheet() {
    // Crear un método de pago ficticio para tarjeta internacional
    const paymentMethod: PaymentMethod = {
      id: 'card',
      name: 'Tarjeta',
      type: 'card',
      logo: 'assets/images/logos-tdc.svg'
    };
    
    const bottomSheetRef = this.bottomSheet.open(PaywallPlansSheetComponent, {
      data: { paymentMethod: paymentMethod },
      panelClass: 'custom-bottom-sheet',
      hasBackdrop: true,
      disableClose: false,
      autoFocus: false
    });
    
    bottomSheetRef.afterDismissed().subscribe(result => {
      if (result) {
        // El usuario seleccionó un plan y continuó
        this.selectedPlan = result;
        // Navegar a la página de pago internacional
        this.router.navigate(['/paywall-payment-international']);
      }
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
      panelClass: ['custom-bottom-sheet', 'sin-scroll'],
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

  private loadStripeProducts(): void {
    this.paymentService.getStripeProducts().subscribe({
      next: (products: any[]) => {
        this.plans = products;
        console.log('Productos de Stripe obtenidos:', products);
        // Aquí puedes mapear los productos de Stripe a tus planes si es necesario
        // this.mapStripeProductsToPlans(products);
      },
      error: (error) => {
        console.error('Error al obtener productos de Stripe:', error);
      }
    });
  }
}
