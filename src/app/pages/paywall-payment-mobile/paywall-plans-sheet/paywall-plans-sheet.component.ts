import { Component, Inject, ViewEncapsulation, AfterViewInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatBottomSheetRef, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import { Router } from '@angular/router';
import { PaywallPlansComponent, Plan } from '../../paywall/components/paywall-plans/paywall-plans.component';
import { PaymentMethod } from '../../paywall/components/paywall-payment/paywall-payment.component';
import { MatIconModule } from '@angular/material/icon';

// Importaciones para Swiper
import { register } from 'swiper/element/bundle';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { PaymentService, StripeProduct } from '@shared/services/payment.service';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
// Registrar Swiper
register();

@Component({
  selector: 'app-paywall-plans-sheet',
  standalone: true,
  imports: [CommonModule, PaywallPlansComponent, MatIconModule],
  templateUrl: './paywall-plans-sheet.component.html',
  styleUrls: ['./paywall-plans-sheet.component.scss'],
  encapsulation: ViewEncapsulation.None,
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class PaywallPlansSheetComponent implements AfterViewInit {
  isMobile = true;
  selectedPlan: Plan | null = null;
  private paymentService = inject(PaymentService);
  private tryAndBuyService = inject(TryAndBuyService);
  isUserLoggedIn: boolean = false;
  tryandbuy: boolean = false;
  responseTry: any;
  plans: any[] = [];
  stripeProducts: StripeProduct[] = [];
  // plans: Plan[] = [
  //   {
  //     id: 'monthly',
  //     type: 'monthly',
  //     title: 'Plan Mensual',
  //     price: 4.99,
  //     trial: {
  //       days: 7,
  //       isFree: true
  //     }
  //   },
  //   {
  //     id: 'quarterly',
  //     type: 'quarterly',
  //     title: 'Plan Trimestral',
  //     price: 10.99,
  //     pricePerMonth: 3.66,
  //     discount: '26%',
  //     isSelected: true
  //   },
  //   {
  //     id: 'annual',
  //     type: 'annual',
  //     title: 'Plan Anual',
  //     price: 29.99,
  //     pricePerMonth: 2.50,
  //     discount: '49%'
  //   }
  // ];
  
  constructor(
    private bottomSheetRef: MatBottomSheetRef<PaywallPlansSheetComponent>,
    private router: Router,
    private cdr: ChangeDetectorRef,
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: { paymentMethod: PaymentMethod }
  ) {
    // Verificar si el usuario está logueado
    this.checkLoginStatus();
    
    // Suscribirse al observable del servicio try and buy
    this.tryAndBuyService.tryAndBuy$.subscribe((tryAndBuy: any) => {
      console.log('tryAndBuy', tryAndBuy);
      this.responseTry = tryAndBuy;
      this.tryandbuy = tryAndBuy ? tryAndBuy.active : false;
      this.cdr.markForCheck();
    });
  }
  
  ngOnInit(): void {
    this.loadStripeProducts();
  }

  private loadStripeProducts(): void {
    this.paymentService.getStripeProducts().subscribe({
      next: (products: any[]) => {
        // Filtrar solo los productos activos
        this.plans = products.filter(product => product.active === true);
        console.log('Productos de Stripe obtenidos (solo activos):', this.plans);
        
        // Establecer el plan seleccionado DESPUÉS de cargar los datos
        if (this.plans.length > 0) {
          // Seleccionar el segundo plan si existe, o el primero como fallback
          const defaultIndex = this.plans.length > 1 ? 1 : 0;
          this.selectPlan(this.plans[defaultIndex]);
        }
        
        // Aquí puedes mapear los productos de Stripe a tus planes si es necesario
        // this.mapStripeProductsToPlans(products);
      },
      error: (error) => {
        console.error('Error al obtener productos de Stripe:', error);
        
        // Fallback con datos de prueba si hay error
        this.plans = [
          {
            id: 'monthly',
            name: 'Plan Mensual',
            description: 'Acceso completo mensual',
            price: { amount: 4.99 },
            trial: { days: 7, isFree: true },
            active: true,
            isSelected: false
          },
          {
            id: 'quarterly',
            name: 'Plan Trimestral',
            description: '$3.66 al mes',
            price: { amount: 10.99 },
            discount: '26%',
            active: true,
            isSelected: false
          },
          {
            id: 'annual',
            name: 'Plan Anual',
            description: '$2.50 al mes',
            price: { amount: 29.99 },
            discount: '49%',
            active: true,
            isSelected: false
          }
        ];
        
        // Seleccionar el plan trimestral por defecto
        this.selectPlan(this.plans[1]);
        
        console.log('Usando planes de fallback debido al error');
      }
    });
  }
  
  ngAfterViewInit() {
    // ✅ MEJORADO: Esperar a que los planes estén cargados antes de inicializar swiper
    this.waitForPlansAndInitializeSwiper();
  }
  
  private waitForPlansAndInitializeSwiper(): void {
    // Verificar si los planes ya están cargados
    if (this.plans.length > 0) {
      this.initializeSwiper();
    } else {
      // Esperar hasta que los planes estén cargados
      const checkPlans = setInterval(() => {
        if (this.plans.length > 0) {
          clearInterval(checkPlans);
          this.initializeSwiper();
        }
      }, 100);
      
      // Timeout de seguridad después de 5 segundos
      setTimeout(() => {
        clearInterval(checkPlans);
        if (this.plans.length === 0) {
          console.warn('Timeout esperando planes, inicializando swiper sin datos');
          this.initializeSwiper();
        }
      }, 5000);
    }
  }
  
  private initializeSwiper(): void {
    // Inicializar el swiper con ajustes específicos
    setTimeout(() => {
      const swiperEl = document.querySelector('swiper-container');
      if (swiperEl) {
        const swiperParams = {
          slidesPerView: 'auto',
          spaceBetween: 16,
          centeredSlides: true,
          initialSlide: this.plans.length > 1 ? 1 : 0, // ✅ MEJORADO: Usar índice dinámico
          grabCursor: true,
          centerInsufficientSlides: true,
          slideToClickedSlide: true,
          speed: 300,
          centerMode: true,
          centerPadding: '60px',
          slidesOffsetBefore: 0,
          slidesOffsetAfter: 0,
          watchSlidesProgress: true,
          watchSlidesVisibility: true
        };
        
        // Aplicar la configuración
        Object.assign(swiperEl, swiperParams);
        
        // Inicializar el swiper
        swiperEl.initialize();
        
        // ✅ MEJORADO: Forzar ir al slide correcto después de inicializar
        const targetSlide = this.plans.length > 1 ? 1 : 0;
        setTimeout(() => {
          swiperEl.swiper.slideTo(targetSlide, 0);
        }, 50);
        
        // Evento cuando cambia el slide
        swiperEl.addEventListener('slidechange', (event) => {
          const [swiper] = event.detail;
          if (swiper && typeof swiper.activeIndex === 'number' && this.plans[swiper.activeIndex]) {
            this.selectPlan(this.plans[swiper.activeIndex]);
          }
        });
        
        // Asegurar que el swiper esté centrado después de inicializarse
        setTimeout(() => {
          const wrapper = document.querySelector('.swiper-wrapper');
          if (wrapper) {
            wrapper.classList.add('centered-wrapper');
          }
          // Volver a centrar el slide correcto
          swiperEl.swiper.slideTo(targetSlide, 300);
        }, 200);
      }
    }, 100);
  }
  
  checkLoginStatus() {
    // Verificar si existe un token en localStorage
    const token = localStorage.getItem('token');
    this.isUserLoggedIn = !!token;
  }
  
  onPlanSelected(plan: Plan): void {
    this.selectedPlan = plan;
  }
  
  selectPlan(plan: Plan): void {
    console.log('📋 Seleccionando plan:', plan);
    
    // Desmarcar todos los planes
    this.plans.forEach(p => p.isSelected = false);
    
    // Marcar el plan seleccionado
    plan.isSelected = true;
    this.selectedPlan = plan;
    
    console.log('✅ Plan seleccionado:', this.selectedPlan);
  }
  
  onContinue(): void {
    if (this.selectedPlan) {
      // Guardar el plan seleccionado
      localStorage.setItem('selectedPlan', JSON.stringify(this.selectedPlan));
      
      // Guardar el método de pago
      localStorage.setItem('selectedPaymentMethod', JSON.stringify(this.data.paymentMethod));
      
      // Cerrar el bottom sheet
      this.bottomSheetRef.dismiss(this.selectedPlan);
      
      // Solo navegar al registro si el usuario no está logueado
      if (!this.isUserLoggedIn) {
        // Si no está logueado, navegar a la página de registro
        this.router.navigate(['/paywall-register']);
        console.log('Usuario no logueado, redirigiendo a registro');
      } else {
        // Si el usuario ya está logueado, no hacer nada más
        console.log('Usuario ya logueado, no se requiere registro');
      }
    }
  }
  
  onClose(): void {
    this.bottomSheetRef.dismiss();
  }
  
  // ✅ AGREGADO: Método para trackBy en ngFor
  trackByPlanId(index: number, plan: any): any {
    return plan.id || index;
  }
}
