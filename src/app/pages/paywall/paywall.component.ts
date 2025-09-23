import {
  Component,
  OnInit,
  HostListener,
  inject,
  signal,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { Router, ActivatedRoute } from "@angular/router";
import { PaywallDescriptionComponent } from "./components/paywall-description/paywall-description.component";
import {
  PaywallPaymentComponent,
  PaymentMethod,
} from "./components/paywall-payment/paywall-payment.component";
import { PaywallFooterComponent } from "./components/paywall-footer/paywall-footer.component";
import { PaywallHeaderComponent } from "./components/paywall-header/paywall-header.component";
import {
  Plan,
} from "./components/paywall-plans/paywall-plans.component";
import { PaywallPlansModalComponent } from "./components/paywall-plans-modal/paywall-plans-modal.component";
import { PaywallPlansInternationalComponent } from "./components/paywall-plans-international/paywall-plans-international.component";
import { PaywallPlansSheetComponent } from "../paywall-payment-mobile/paywall-plans-sheet/paywall-plans-sheet.component";
import { UtilsService } from "@shared/utils/utils.service";
import { ConfigGlobalDto } from "@shared/interfaces/config-global.interface";
import { ModalService } from "@shared/services/modal.service";
import { PaywallResolverData } from "./resolvers/paywall.resolver";
import { COUNTRIES_PAYMENTS_NATIONAL, PAYMENT_CARD, PAYMENT_METHODS, PAYMENT_METHODS_PE } from "@shared/constants/paywall.const";
import { ClickTrackingService } from "@shared/services/click-tracking.service";

@Component({
  selector: "app-paywall",
  standalone: true,
  imports: [
    CommonModule,
    PaywallDescriptionComponent,
    PaywallPaymentComponent,
    PaywallFooterComponent,
    PaywallHeaderComponent,
    PaywallPlansModalComponent,
    PaywallPlansInternationalComponent,
    PaywallPlansSheetComponent,
  ],
  templateUrl: "./paywall.component.html",
  styleUrls: ["./paywall.component.scss"],
})
export class PaywallComponent implements OnInit {
  isMobile = signal(false);
  selectedPaymentMethod = signal<PaymentMethod | null>(null);
  selectedPlan = signal<Plan | null>(null);
  userData = signal<any>(null);
  isVenezuela = signal(true);
  isPE = signal(false);
  tryAndBuy = signal<ConfigGlobalDto | undefined | null>(null);
  plans = signal<any[]>([]);
  paymentMethods = signal<PaymentMethod[]>(PAYMENT_METHODS);
  countryCode = signal<string>("");
  countriesPaymentsNational = COUNTRIES_PAYMENTS_NATIONAL;
  // Servicios inyectados
  private router = inject(Router);
  private activatedRoute = inject(ActivatedRoute);
  private modalService = inject(ModalService);
  private utilsService = inject(UtilsService);
  private clickTrackingService = inject(ClickTrackingService);

  ngOnInit() {
    const resolverData: PaywallResolverData =
      this.activatedRoute.snapshot.data["data"];
    console.log("resolverData", resolverData);
    
    // Capturar click_id de los query parameters al inicializar SOLO si existe
    console.log('🏠 PaywallComponent: Iniciando captura de click_id...');
    this.activatedRoute.queryParams.subscribe(params => {
      console.log('🏠 PaywallComponent: Query params recibidos:', params);
      this.clickTrackingService.captureClickIdFromUrl(params);
    });
    
    this.tryAndBuy.set(resolverData.tryAndBuy);
    this.isVenezuela.set(resolverData.isVenezuela);
    this.countryCode.set(resolverData.countryCode);
    this.plans.set(resolverData.stripeProducts);
    this.isPE.set(resolverData.countryCode === "PE");
    this.paymentMethods.set(this.isPE() ? PAYMENT_METHODS_PE : PAYMENT_METHODS);
    this.onResize();
  }

  @HostListener("window:resize", ["$event"])
  onResize() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);

    if (isMobile && this.tryAndBuy()?.active && this.countriesPaymentsNational.includes(this.countryCode())) {
      this.router.navigate(["/paywall-payment-mobile"]);
    }
  }

  onPaymentMethodSelected(method: PaymentMethod) {
    this.selectedPaymentMethod.set(method);
  }

  onPlanSelected(plan: Plan) {
    this.selectedPlan.set(plan);
  }

  onRegisterComplete(userData: any) {
    this.userData.set(userData);
  }

  onContinue() {
    if (this.isMobile()) {
      this.handleMobileContinue();
      return;
    }
    
    this.handleDesktopContinue();
  }

  private handleMobileContinue(): void {
    if (this.countriesPaymentsNational.includes(this.countryCode())) {
      this.router.navigate(["/paywall-payment-mobile"]);
      return;
    }
    
    this.openPlansSheet();
  }

  private handleDesktopContinue(): void {
    if (this.countriesPaymentsNational.includes(this.countryCode())) {
      this.handleVenezuelaContinue();
      return;
    }

    this.handleInternationalContinue();
  }

  private handleVenezuelaContinue(): void {
    const paymentMethod = this.selectedPaymentMethod();
    
    if (!paymentMethod) {
      return;
    }

    switch (paymentMethod.type) {
      case 'mobile':
        this.handleMobilePayment(paymentMethod.id);
        break;
      case 'card':
        this.openPlansModal();
        break;
      default:
        this.navigateToRegister();
        break;
    }
  }

  private handleMobilePayment(operatorId: string): void {
    const route = this.paymentMethods().find(method => method.id === operatorId)?.url;
    if (route) {
      this.router.navigate([route]);
    }
  }

  private handleInternationalContinue(): void {
    if (this.selectedPlan()) {
      this.setPlanInLocalStorage();
      this.router.navigate(['/paywall-payment-international']);
    }
  }

  private setPlanInLocalStorage(plan = this.selectedPlan()): void {
    localStorage.setItem("selectedPlan", JSON.stringify(plan));
  }

  private setPaymentMethodLocalStorage(paymentMethod = this.selectedPaymentMethod()): void {
    localStorage.setItem(
        "selectedPaymentMethod",
        JSON.stringify(paymentMethod)
      );
  }

  navigateToRegister() {
    if (this.selectedPlan()) {
      this.setPlanInLocalStorage();
    } else {
      const defaultPlan = this.plans()?.[1] || null;
      this.setPlanInLocalStorage(defaultPlan);
    }

    if (this.selectedPaymentMethod()) {
      this.setPaymentMethodLocalStorage();
    }

    this.router.navigate(["/paywall-register"]);
  }

  openPlansModal() {
    const dialogRef = this.modalService.openCustomModal(
      PaywallPlansModalComponent,
      {
        width: "770px",
        maxWidth: "95vw",
        height: "456px",
        panelClass: "plans-modal-dialog",
        data: {
          selectedPlan: this.selectedPlan(),
          paymentMethod: this.selectedPaymentMethod(),
        },
      }
    );

    dialogRef
      .afterClosed()
      .subscribe(() => {
        const planData = localStorage.getItem("selectedPlan");
        if (planData && !this.countriesPaymentsNational.includes(this.countryCode())) {
          this.router.navigate(["/paywall-payment-international"]);
        }
      });
  }

  openPlansSheet() {
    const bottomSheetRef = this.modalService.openBottomSheet(PaywallPlansSheetComponent, {
      data: {
        paymentMethod: PAYMENT_CARD,
        resolverData: {
          stripeProducts: this.plans(),
          tryAndBuy: this.tryAndBuy(),
          selectedPlan: this.selectedPlan(),
        }
      },
      panelClass: "custom-bottom-sheet",
      hasBackdrop: true,
      disableClose: false,
    });

    bottomSheetRef.afterDismissed().subscribe((result: any) => {
      if (result) {
        this.router.navigate(['/paywall-payment-international']);
      }
    });
  }

  onTermsClick() {
    this.modalService.openTermsAndConditions({
      panelClass: "custom-bottom-sheet",
    });
  }

  closeSheet() {
    this.modalService.closeBottomSheets();
  }
}
