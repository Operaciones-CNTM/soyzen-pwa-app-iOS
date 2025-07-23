import { Component, inject, OnInit, output, ViewEncapsulation, HostListener, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaymentService, StripeProduct } from '@shared/services/payment.service';
import { UtilsService } from '@shared/utils/utils.service';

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
  planSelected = output<Plan>();
  private paymentService = inject(PaymentService);
  private utilsService = inject(UtilsService);

  isMobile = signal(false);
  plans = signal<any[]>([]);
  stripeProducts: StripeProduct[] = [];

  ngOnInit(): void {
    this.updateDeviceInfo();
    this.loadStripeProducts();
  }

  @HostListener('window:resize', ['$event'])
  onResize() {
    this.updateDeviceInfo();
  }

  private updateDeviceInfo() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }

  private loadStripeProducts(): void {
    this.paymentService.getStripeProducts().subscribe({
      next: (products: any[]) => {
        // Filtrar solo los productos activos
        const activePlans = products.filter(product => product.active === true);
        this.plans.set(activePlans);
        
        // Seleccionar el plan trimestral por defecto
        this.selectQuarterlyPlanAsDefault();
      },
      error: (error) => {
        console.error('Error al obtener productos de Stripe:', error);
      }
    });
  }

  private selectQuarterlyPlanAsDefault(): void {
    const currentPlans = this.plans();
    // Primero, deseleccionar todos los planes
    currentPlans.forEach(plan => plan.isSelected = false);
    
    // Buscar el plan trimestral (puede ser por nombre, descripción, o metadata)
    const quarterlyPlan = currentPlans.find(plan => 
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
    } else {
      // Si no se encuentra plan trimestral, seleccionar el primer plan disponible
      if (currentPlans.length > 0) {
        currentPlans[0].isSelected = true;
        this.planSelected.emit(currentPlans[0]);
      }
    }
    
    // Update the signal with the modified plans
    this.plans.set([...currentPlans]);
  }

  private mapStripeProductsToPlans(stripeProducts: StripeProduct[]): void {
    // Mapea los productos de Stripe a tus planes locales
    // Puedes reemplazar o actualizar tus planes existentes con los datos reales
    if (stripeProducts && stripeProducts.length > 0) {
      // Ejemplo de mapeo - ajusta según tus necesidades
      const mappedPlans = stripeProducts.map((product, index) => ({
        id: product.id,
        type: product.price.recurring.interval,
        title: product.name,
        price: product.price.amount / 100, // Stripe maneja centavos
        pricePerMonth: product.price.recurring.interval !== 'month' ? (product.price.amount / 100) / (product.price.recurring.interval_count || 1) : undefined,
        isSelected: index === 0 // Selecciona el primer plan por defecto
      }));
      this.plans.set(mappedPlans);
    }
  }

  selectPlan(plan: Plan): void {
    const currentPlans = this.plans();
    currentPlans.forEach(p => p.isSelected = false);
    plan.isSelected = true;
    this.plans.set([...currentPlans]);
    this.planSelected.emit(plan);
  }
} 