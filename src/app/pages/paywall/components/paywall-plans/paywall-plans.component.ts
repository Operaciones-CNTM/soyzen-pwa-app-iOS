import { Component, EventEmitter, inject, Input, OnInit, Output, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaymentService, StripeProduct } from '@shared/services/payment.service';

export interface Plan {
  id: string;
  type: string;
  title: string;
  price: number;
  pricePerMonth?: number;
  discount?: string;
  trial?: {
    days: number;
    isFree: boolean;
  };
  isSelected?: boolean;
}

@Component({
  selector: 'app-paywall-plans',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paywall-plans.component.html',
  styleUrls: ['./paywall-plans.component.scss'],
  encapsulation: ViewEncapsulation.Emulated
})
export class PaywallPlansComponent implements OnInit {
  @Input() isMobile: boolean = false;
  @Output() planSelected = new EventEmitter<Plan>();
  private paymentService = inject(PaymentService);

  plans: any[] = [];
  // plans: Plan[] = [
  //   {
  //     id: 'monthly',
  //     type: 'monthly',
  //     title: 'Plan Mensual qk',
  //     price: 4.99,
  //     trial: {
  //       days: 7,
  //       isFree: true
  //     },
 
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

  stripeProducts: StripeProduct[] = [];

  constructor() {}

  ngOnInit(): void {
    this.loadStripeProducts();
  }

  private loadStripeProducts(): void {
    this.paymentService.getStripeProducts().subscribe({
      next: (products: any[]) => {
        // Filtrar solo los productos activos
        this.plans = products.filter(product => product.active === true);
        
        // Seleccionar el plan trimestral por defecto
        this.selectQuarterlyPlanAsDefault();
        
        console.log('Productos de Stripe obtenidos (solo activos):', this.plans);
        // Aquí puedes mapear los productos de Stripe a tus planes si es necesario
        // this.mapStripeProductsToPlans(products);
      },
      error: (error) => {
        console.error('Error al obtener productos de Stripe:', error);
      }
    });
  }

  private selectQuarterlyPlanAsDefault(): void {
    // Primero, deseleccionar todos los planes
    this.plans.forEach(plan => plan.isSelected = false);
    
    // Buscar el plan trimestral (puede ser por nombre, descripción, o metadata)
    const quarterlyPlan = this.plans.find(plan => 
      plan.name?.toLowerCase().includes('trimestral') ||
      plan.name?.toLowerCase().includes('quarterly') ||
      plan.description?.toLowerCase().includes('trimestral') ||
      plan.description?.toLowerCase().includes('quarterly') ||
      (plan.price?.recurring?.interval === 'month' && plan.price?.recurring?.interval_count === 3)
    );
    
    if (quarterlyPlan) {
      quarterlyPlan.isSelected = true;
      // Emitir el evento de selección automática
      this.planSelected.emit(quarterlyPlan);
      console.log('Plan trimestral seleccionado por defecto:', quarterlyPlan);
    } else {
      // Si no se encuentra plan trimestral, seleccionar el primer plan disponible
      if (this.plans.length > 0) {
        this.plans[0].isSelected = true;
        this.planSelected.emit(this.plans[0]);
        console.log('Plan trimestral no encontrado, seleccionando primer plan disponible:', this.plans[0]);
      }
    }
  }

  private mapStripeProductsToPlans(stripeProducts: StripeProduct[]): void {
    // Mapea los productos de Stripe a tus planes locales
    // Puedes reemplazar o actualizar tus planes existentes con los datos reales
    if (stripeProducts && stripeProducts.length > 0) {
      // Ejemplo de mapeo - ajusta según tus necesidades
      this.plans = stripeProducts.map((product, index) => ({
        id: product.id,
        type: product.price.recurring.interval,
        title: product.name,
        price: product.price.amount / 100, // Stripe maneja centavos
        pricePerMonth: product.price.recurring.interval !== 'month' ? (product.price.amount / 100) / (product.price.recurring.interval_count || 1) : undefined,
        isSelected: index === 0 // Selecciona el primer plan por defecto
      }));
      console.log('Planes actualizados con datos de Stripe:', this.plans);
    }
  }

  selectPlan(plan: Plan): void {
    this.plans.forEach(p => p.isSelected = false);
    plan.isSelected = true;
    this.planSelected.emit(plan);
  }
} 