import {
  Component,
  Inject,
  ViewEncapsulation,
  AfterViewInit,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { MAT_BOTTOM_SHEET_DATA } from "@angular/material/bottom-sheet";
import { ModalService } from "@shared/services/modal.service";
import { Plan } from "../../paywall/components/paywall-plans/paywall-plans.component";
import { PaymentMethod } from "../../paywall/components/paywall-payment/paywall-payment.component";
import { MatIconModule } from "@angular/material/icon";

// Importaciones para Swiper
import { register } from "swiper/element/bundle";
import { CUSTOM_ELEMENTS_SCHEMA } from "@angular/core";
import { ConfigGlobalDto } from "@shared/interfaces/config-global.interface";
import { StripeProduct } from "@shared/services/payment.service";
import { getFormattedPlanAmount } from "@shared/utils/plan-amount.helper";
// Registrar Swiper
register();

interface PaywallPlansData {
  stripeProducts: StripeProduct[];
  tryAndBuy: ConfigGlobalDto;
  selectedPlan: StripeProduct | null;
}

@Component({
  selector: "app-paywall-plans-sheet",
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: "./paywall-plans-sheet.component.html",
  styleUrls: ["./paywall-plans-sheet.component.scss"],
  encapsulation: ViewEncapsulation.None,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class PaywallPlansSheetComponent implements OnInit, AfterViewInit {
  isMobile = signal(true);
  selectedPlan = signal<any>(null);
  isUserLoggedIn = signal(false);
  tryAndBuy = signal<any>(null);
  plans = signal<any[]>([]);

  private modalService = inject(ModalService);

  constructor(
    @Inject(MAT_BOTTOM_SHEET_DATA)
    public data: {
      paymentMethod: PaymentMethod;
      resolverData: PaywallPlansData;
    }
  ) {
    this.checkLoginStatus();
  }

  get isActiveTryAndBuy(): boolean {
    return this.tryAndBuy()?.active;
  }

  get daysTryAndBuy(): number {
    return this.tryAndBuy()?.days || 0;
  }

  ngOnInit(): void {
    this.loadDataFromResolver();
  }

  private loadDataFromResolver(): void {
    const resolverData = this.data.resolverData;

    if (resolverData) {
      this.plans.set(resolverData.stripeProducts);
      this.tryAndBuy.set(resolverData.tryAndBuy);

      if (resolverData.selectedPlan) {
        this.selectedPlan.set(resolverData.selectedPlan);
      }
    } else {
      this.plans.set([]);
      this.tryAndBuy.set(null);
      this.selectedPlan.set(null);
    }
  }

  ngAfterViewInit() {
    this.waitForPlansAndInitializeSwiper();
  }

  private waitForPlansAndInitializeSwiper(): void {
    // Verificar si los planes ya están cargados
    if (this.plans()?.length > 0) {
      this.initializeSwiper();
    } else {
      // Esperar hasta que los planes estén cargados
      const checkPlans = setInterval(() => {
        if (this.plans().length > 0) {
          clearInterval(checkPlans);
          this.initializeSwiper();
        }
      }, 100);

      // Timeout de seguridad después de 5 segundos
      setTimeout(() => {
        clearInterval(checkPlans);
        if (this.plans().length === 0) {
          console.warn(
            "Timeout esperando planes, inicializando swiper sin datos"
          );
          this.initializeSwiper();
        }
      }, 5000);
    }
  }

  private initializeSwiper(): void {
    // Inicializar el swiper con ajustes específicos
    setTimeout(() => {
      const swiperEl = document.querySelector("swiper-container");
      if (swiperEl) {
        const initialSlideIndex = this.plans().length > 1 ? 1 : 0;
        const swiperParams = {
          slidesPerView: "auto",
          spaceBetween: 16,
          centeredSlides: true,
          centerInsufficientSlides: true,
          initialSlide: initialSlideIndex,
          grabCursor: true,
          slideToClickedSlide: true,
          speed: 300,
          simulateTouch: true,
          touchRatio: 1,
          resistance: true,
          resistanceRatio: 0.25,
          preventInteractionOnTransition: false,
          allowTouchMove: true,
          watchSlidesProgress: true,
          watchSlidesVisibility: true,
          loopedSlides: 0,
          centeredSlidesBounds: true,
        };

        // Aplicar la configuración
        Object.assign(swiperEl, swiperParams);

        // Inicializar el swiper
        swiperEl.initialize();

        // Ir al slide inicial después de la inicialización
        setTimeout(() => {
          if (swiperEl.swiper && this.plans().length > 0) {
            swiperEl.swiper.slideTo(initialSlideIndex, 0);
            // Seleccionar el plan correspondiente al slide inicial
            if (this.plans()[initialSlideIndex]) {
              this.selectPlan(this.plans()[initialSlideIndex]);
            }
          }
        }, 50);

        // Evento cuando cambia el slide
        swiperEl.addEventListener("slidechange", (event) => {
          const [swiper] = event.detail;
          if (
            swiper &&
            typeof swiper.activeIndex === "number" &&
            this.plans()[swiper.activeIndex]
          ) {
            this.selectPlan(this.plans()[swiper.activeIndex]);
          }
        });
      }
    }, 100);
  }

  checkLoginStatus() {
    // Verificar si existe un token en localStorage
    const token = localStorage.getItem("token");
    this.isUserLoggedIn.set(!!token);
  }

  onPlanSelected(plan: Plan): void {
    this.selectedPlan.set(plan);
  }

  selectPlan(plan: Plan): void {
    // Desmarcar todos los planes
    const currentPlans = this.plans();
    currentPlans.forEach((p) => (p.isSelected = false));

    // Marcar el plan seleccionado
    plan.isSelected = true;
    this.plans.set([...currentPlans]); // Actualizar el signal
    this.selectedPlan.set(plan);
  }

  onContinue(): void {
    const selectedPlan = this.selectedPlan();
    if (selectedPlan) {
      // Guardar el plan seleccionado
      localStorage.setItem("selectedPlan", JSON.stringify(selectedPlan));

      // Guardar el método de pago
      localStorage.setItem(
        "selectedPaymentMethod",
        JSON.stringify(this.data.paymentMethod)
      );

      // Cerrar el bottom sheet pasando el resultado
      this.modalService.closeBottomSheets(selectedPlan);
    }
  }

  onClose(): void {
    this.modalService.closeBottomSheets();
  }

  getAmountPlan(plan: StripeProduct): string {
    return getFormattedPlanAmount(plan);
  }

  getDescriptionPlan(plan: StripeProduct): string {
    return plan.metadata?.descripcion
      ? plan.metadata?.descripcion
      : plan.description;
  }
}
