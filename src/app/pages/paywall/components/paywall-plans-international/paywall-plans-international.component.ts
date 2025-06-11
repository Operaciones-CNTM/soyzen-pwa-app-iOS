import { Component, Input, Output, EventEmitter, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaymentService } from '@shared/services/payment.service';

export interface Plan {
  id: string;
  type: string;
  title: string;
  price: number;
  pricePerMonth?: number;
  isSelected?: boolean;
  trial?: {
    days: number;
    isFree: boolean;
  };
  discount?: string;
}

@Component({
  selector: 'app-paywall-plans-international',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paywall-plans-international.component.html',
  styleUrls: ['./paywall-plans-international.component.scss']
})
export class PaywallPlansInternationalComponent implements OnInit {
  @Input() isMobile: boolean = false;
  // @Input() plans: Plan[] = [];
  @Output() planSelected = new EventEmitter<Plan>();
  private paymentService = inject(PaymentService);
  plans: any[] = [];

  ngOnInit() {
    this.loadStripeProducts();
    // if (!this.plans || this.plans.length === 0) {
    //   this.plans = [
    //     // 1. Plan Anual (primero)
    //     {
    //       id: 'annual',
    //       type: 'annual',
    //       title: 'Plan Anual',
    //       price: 29.99,
    //       pricePerMonth: 2.50,
    //       discount: '49%',
    //       isSelected: true
    //     },
    //     // 2. Plan Trimestral (segundo)
    //     {
    //       id: 'quarterly',
    //       type: 'quarterly',
    //       title: 'Plan Trimestral',
    //       price: 10.99,
    //       pricePerMonth: 3.66,
    //       discount: '26%'
    //     },
    //     // 3. Plan Mensual (tercero)
    //     {
    //       id: 'monthly',
    //       type: 'monthly',
    //       title: 'Plan Mensual',
    //       price: 4.99,
    //       trial: {
    //         days: 7,
    //         isFree: true
    //       }
    //     }
    //   ];
    // }
  }

  private loadStripeProducts(): void {
    this.paymentService.getStripeProducts().subscribe({
      next: (products: any[]) => {
        // Filtrar solo los productos activos
        this.plans = products.filter(product => product.active === true);
        
        // Seleccionar el plan trimestral por defecto
        this.selectQuarterlyPlanAsDefault();
        
        console.log('Productos de Stripe obtenidos (solo activos):', this.plans);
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

  selectPlan(plan: Plan) {
    this.plans.forEach(p => p.isSelected = p.id === plan.id);
    this.planSelected.emit(plan);
  }
} 