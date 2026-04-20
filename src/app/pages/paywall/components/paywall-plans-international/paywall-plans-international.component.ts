import {
  Component,
  output,
  OnInit,
  inject,
  HostListener,
  signal,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { PaymentService, StripeProduct } from "@shared/services/payment.service";
import { UtilsService } from "@shared/utils/utils.service";
import { getFormattedPlanAmount } from "@shared/utils/plan-amount.helper";

type StripePlan = StripeProduct & { isSelected?: boolean };

@Component({
  selector: "app-paywall-plans-international",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./paywall-plans-international.component.html",
  styleUrls: ["./paywall-plans-international.component.scss"],
})
export class PaywallPlansInternationalComponent implements OnInit {
  planSelected = output<StripePlan>();
  private paymentService = inject(PaymentService);
  private utilsService = inject(UtilsService);
  
  isMobile = signal(false);
  plans = signal<StripePlan[]>([]);

  ngOnInit() {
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
      next: (products: StripeProduct[]) => {
        // Filtrar solo los productos activos
        const activePlans = products.filter(
          (product) => product.active === true
        );
        this.plans.set(activePlans);

        // Seleccionar el plan trimestral por defecto
        this.selectQuarterlyPlanAsDefault();
      },
      error: (error) => {
        console.error("Error al obtener productos de Stripe:", error);
      },
    });
  }

  private selectQuarterlyPlanAsDefault(): void {
    const currentPlans = this.plans();
    // Primero, deseleccionar todos los planes
    currentPlans.forEach((plan) => (plan.isSelected = false));

    // Buscar el plan trimestral (puede ser por nombre, descripción, o metadata)
    const quarterlyPlan = currentPlans.find(
      (plan) =>
        plan.name?.toLowerCase().includes("trimestral") ||
        plan.name?.toLowerCase().includes("quarterly") ||
        plan.description?.toLowerCase().includes("trimestral") ||
        plan.description?.toLowerCase().includes("quarterly") ||
        (plan.price?.recurring?.interval === "month" &&
          plan.price?.recurring?.interval_count === 3)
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

  selectPlan(plan: StripePlan) {
    const currentPlans = this.plans();
    currentPlans.forEach((p) => (p.isSelected = p.id === plan.id));
    this.plans.set([...currentPlans]);
    this.planSelected.emit(plan);
  }

  getAmountPlan(plan: StripeProduct): string {
    return getFormattedPlanAmount(plan);
  }

  getDescriptionPlan(plan: StripeProduct): string {
    return plan.metadata?.descripcion
      ? plan.metadata?.descripcion
      : plan.description;
  }

  getTagText(plan: StripeProduct): string {
    const description = this.getDescriptionPlan(plan).toLowerCase();
    if (description.includes("gratis")) {
      return "Prueba hoy";
    }
    return plan.metadata?.ahorro || "";
  }

  getPlanInfoText(plan: StripeProduct): string {
    const description = this.getDescriptionPlan(plan);
    return description || "";
  }
}
