import { Component, Inject, ViewEncapsulation, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatBottomSheetRef, MAT_BOTTOM_SHEET_DATA } from '@angular/material/bottom-sheet';
import { Router } from '@angular/router';
import { PaywallPlansComponent, Plan } from '../../paywall/components/paywall-plans/paywall-plans.component';
import { PaymentMethod } from '../../paywall/components/paywall-payment/paywall-payment.component';
import { MatIconModule } from '@angular/material/icon';

// Importaciones para Swiper
import { register } from 'swiper/element/bundle';
import { CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';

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
  isUserLoggedIn: boolean = false;
  plans: Plan[] = [
    {
      id: 'monthly',
      type: 'monthly',
      title: 'Plan Mensual',
      price: 4.99,
      trial: {
        days: 7,
        isFree: true
      }
    },
    {
      id: 'quarterly',
      type: 'quarterly',
      title: 'Plan Trimestral',
      price: 10.99,
      pricePerMonth: 3.66,
      discount: '26%',
      isSelected: true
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
  
  constructor(
    private bottomSheetRef: MatBottomSheetRef<PaywallPlansSheetComponent>,
    private router: Router,
    @Inject(MAT_BOTTOM_SHEET_DATA) public data: { paymentMethod: PaymentMethod }
  ) {
    // Establecer el plan trimestral como seleccionado por defecto
    this.selectedPlan = this.plans[1];
    
    // Verificar si el usuario está logueado
    this.checkLoginStatus();
  }
  
  ngAfterViewInit() {
    // Inicializar el swiper con ajustes específicos
    setTimeout(() => {
      const swiperEl = document.querySelector('swiper-container');
      if (swiperEl) {
        const swiperParams = {
          slidesPerView: 'auto',
          spaceBetween: 16,
          centeredSlides: true,
          initialSlide: 1,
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
        
        // Forzar ir al slide del plan trimestral después de inicializar
        setTimeout(() => {
          swiperEl.swiper.slideTo(1, 0);
        }, 50);
        
        // Evento cuando cambia el slide
        swiperEl.addEventListener('slidechange', (event) => {
          const [swiper] = event.detail;
          if (swiper && typeof swiper.activeIndex === 'number') {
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
          swiperEl.swiper.slideTo(1, 300);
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
    // Desmarcar todos los planes
    this.plans.forEach(p => p.isSelected = false);
    
    // Marcar el plan seleccionado
    plan.isSelected = true;
    this.selectedPlan = plan;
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
}
