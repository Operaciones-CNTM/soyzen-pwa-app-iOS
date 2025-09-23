import {
  Component,
  inject,
  OnInit,
  output,
  ViewEncapsulation,
  HostListener,
  signal,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  PaymentService,
  StripeProduct,
} from "@shared/services/payment.service";
import { UtilsService } from "@shared/utils/utils.service";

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
  selector: "app-paywall-plans",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./paywall-plans.component.html",
  styleUrls: ["./paywall-plans.component.scss"],
  encapsulation: ViewEncapsulation.Emulated,
})
export class PaywallPlansComponent implements OnInit {
  planSelected = output<Plan>();
  private paymentService = inject(PaymentService);
  private utilsService = inject(UtilsService);

  isMobile = signal(false);
  plans = signal<any[]>([]);
  stripeProducts: StripeProduct[] = [];

  ngOnInit(): void {
    this.detectDevice();
    this.loadStripeProducts();
  }

  @HostListener("window:resize", ["$event"])
  onResize() {
    this.detectDevice();
  }

  private detectDevice() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }

  private loadStripeProducts(): void {
    this.paymentService.getStripeProducts().subscribe({
      next: (products: StripeProduct[]) => {
        const activePlans = products.filter(
          (product) => product.active === true
        );
        this.plans.set(activePlans);

        this.selectQuarterlyPlanAsDefault();
      },
      error: (error) => {
        console.error("Error al obtener productos de Stripe:", error);
      },
    });
  }

  private selectQuarterlyPlanAsDefault(): void {
    const currentPlans = this.plans();
    currentPlans.forEach((plan) => (plan.isSelected = false));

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
      this.planSelected.emit(quarterlyPlan);
    } else if (currentPlans.length > 0) {
      currentPlans[0].isSelected = true;
      this.planSelected.emit(currentPlans[0]);
    }

    this.plans.set([...currentPlans]);
  }

  selectPlan(plan: Plan): void {
    const currentPlans = this.plans();
    currentPlans.forEach((p) => (p.isSelected = false));
    plan.isSelected = true;
    this.plans.set([...currentPlans]);
    this.planSelected.emit(plan);
  }

  getAmountPlan(plan: StripeProduct): string {
    // console.log("plan", plan);
    return plan.metadata?.monto
      ? plan.metadata?.monto
      : `$${plan.price?.amount}`;
  }

  getDescriptionPlan(plan: StripeProduct): string {
    return plan.metadata?.descripcion
      ? plan.metadata?.descripcion
      : plan.description;
  }
}
