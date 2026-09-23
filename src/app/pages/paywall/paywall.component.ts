import {
  AfterViewInit,
  Component,
  OnDestroy,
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
import { PaywallPlansModalComponent } from "./components/paywall-plans-modal/paywall-plans-modal.component";
import { PaywallPlansInternationalComponent } from "./components/paywall-plans-international/paywall-plans-international.component";
import { PaywallPlansSheetComponent } from "../paywall-payment-mobile/paywall-plans-sheet/paywall-plans-sheet.component";
import { PaywallHowItWorksModalComponent } from "./components/paywall-how-it-works-modal/paywall-how-it-works-modal.component";
import { UtilsService } from "@shared/utils/utils.service";
import { ConfigGlobalDto } from "@shared/interfaces/config-global.interface";
import { ModalService } from "@shared/services/modal.service";
import { PaywallResolverData } from "./resolvers/paywall.resolver";
import { COUNTRIES_PAYMENTS_NATIONAL, PAYMENT_CARD, PAYMENT_METHODS, PAYMENT_METHODS_PE } from "@shared/constants/paywall.const";
import { ClickTrackingService } from "@shared/services/click-tracking.service";
import { MatIconModule } from "@angular/material/icon";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";
import { BpResolveResponse } from "@shared/interfaces/bp.interface";
import { BpService } from "@shared/services/bp.service";
import { UrlParamManagerService } from "../../services/url-param-manager.service";
import {
  PaywallBpLandingComponent,
  BpOperatorId,
} from "./components/paywall-bp-landing/paywall-bp-landing.component";

@Component({
  selector: "app-paywall",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    PaywallDescriptionComponent,
    PaywallPaymentComponent,
    PaywallFooterComponent,
    PaywallHeaderComponent,
    PaywallPlansModalComponent,
    PaywallPlansInternationalComponent,
    PaywallPlansSheetComponent,
    PaywallBpLandingComponent,
  ],
  templateUrl: "./paywall.component.html",
  styleUrls: ["./paywall.component.scss"],
})
export class PaywallComponent implements OnInit, AfterViewInit, OnDestroy {
  isMobile = signal(false);
  selectedPaymentMethod = signal<PaymentMethod | null>(null);
  selectedPlan = signal<any | null>(null);
  userData = signal<any>(null);
  isVenezuela = signal(true);
  isPE = signal(false);
  tryAndBuy = signal<ConfigGlobalDto | undefined | null>(null);
  /** Móvil internacional: expande beneficios extra al pulsar "Leer más" */
  showAllBenefitsInternational = signal(false);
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
  private weglotLanguageService = inject(WeglotLanguageService);
  private bpService = inject(BpService);
  private urlParamManager = inject(UrlParamManagerService);
  bpLandingData = signal<BpResolveResponse | null>(null);
  showBpLanding = signal(false);
  private mutationObserver: MutationObserver | null = null;
  private mutationDebounceId: number | null = null;
  private observerStopId: number | null = null;
  private translationFallbackTimerId: number | null = null;
  private hasTriggeredObserverRetranslate = false;

  ngOnInit() {
    const resolverData: PaywallResolverData =
      this.activatedRoute.snapshot.data["data"];
    const bpData: BpResolveResponse | null =
      this.activatedRoute.snapshot.data["bp"] ?? null;

    if (
      bpData &&
      this.bpService.isEligible(bpData) &&
      !this.urlParamManager.skipBpLanding
    ) {
      this.bpLandingData.set(bpData);
      this.showBpLanding.set(true);
      this.lockBpBodyScroll(true);
      this.urlParamManager.markPaywallShown();
      if (bpData.code) {
        this.urlParamManager.bp = bpData.code;
      }
    }

    // Capturar click_id de los query parameters al inicializar SOLO si existe
    this.activatedRoute.queryParams.subscribe(params => {
      this.clickTrackingService.captureClickIdFromUrl(params);
    });
    
    this.tryAndBuy.set(resolverData.tryAndBuy);
    this.isVenezuela.set(resolverData.isVenezuela);
    this.countryCode.set(resolverData.countryCode);
    this.plans.set(resolverData.stripeProducts);
    this.isPE.set(resolverData.countryCode === "PE");
    this.paymentMethods.set(this.isPE() ? PAYMENT_METHODS_PE : PAYMENT_METHODS);
    if (!this.countriesPaymentsNational.includes(this.countryCode())) {
      this.selectedPaymentMethod.set(PAYMENT_CARD);
    }
    this.onResize();
    this.weglotLanguageService.init();
  }

  ngAfterViewInit(): void {
    // Pausado temporalmente por solicitud:
    // flujo de "forzar traducción" (observer + fallback reload).
  }

  ngOnDestroy(): void {
    this.lockBpBodyScroll(false);
    this.stopTranslationObserver();
    if (this.translationFallbackTimerId) {
      window.clearTimeout(this.translationFallbackTimerId);
      this.translationFallbackTimerId = null;
    }
  }

  @HostListener("window:resize", ["$event"])
  onResize() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);

    // Con landing BP activo no redirigir: en móvil también debe verse el paywall BP.
    if (this.showBpLanding()) {
      // En desktop bloqueamos scroll del document; en móvil el layout scrollea normal.
      this.lockBpBodyScroll(!isMobile);
      return;
    }

    // Fallback por resize (p. ej. desktop → móvil): el guard cubre la entrada inicial.
    if (isMobile && this.countriesPaymentsNational.includes(this.countryCode())) {
      this.router.navigate(["/paywall-payment-mobile"], {
        replaceUrl: true,
        queryParams: this.activatedRoute.snapshot.queryParams,
      });
    }
  }

  onPaymentMethodSelected(method: PaymentMethod) {
    this.selectedPaymentMethod.set(method);
  }

  onPlanSelected(plan: any) {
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

    // Móvil internacional: planes y método ya están en esta pantalla
    this.handleInternationalContinue();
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
    const defaultPlan = this.selectedPlan() || this.plans()?.[1] || this.plans()?.[0] || null;
    if (!defaultPlan) {
      return;
    }

    // En internacional el método es siempre tarjeta.
    if (defaultPlan) {
      this.setPlanInLocalStorage(defaultPlan);
    }

    this.setPaymentMethodLocalStorage(PAYMENT_CARD);
    this.router.navigate(['/paywall-register']);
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

  onBpContinue(operator: BpOperatorId): void {
    const code = this.urlParamManager.bp;
    if (code) {
      this.urlParamManager.bp = code;
    }
    this.router.navigate(["/premium/operator", operator], {
      queryParams: code ? { bp: code } : undefined,
    });
  }

  onBpGoToStandardPaywall(): void {
    this.urlParamManager.skipBpLanding = true;
    this.showBpLanding.set(false);
    this.lockBpBodyScroll(false);
    this.onResize();
  }

  /**
   * En desktop BP el layout es fixed al viewport; sin esto el document
   * también scrollea y aparece el doble scrollbar.
   */
  private lockBpBodyScroll(lock: boolean): void {
    if (typeof document === "undefined") {
      return;
    }
    document.body.classList.toggle("no-scroll", lock);
  }

  openHowItWorksModal() {
    this.modalService.openCustomModal(PaywallHowItWorksModalComponent, {
      width: this.isMobile() ? "343px" : "406px",
      maxWidth: "95vw",
      height: this.isMobile() ? "auto" : "429px",
      panelClass: "how-it-works-modal-dialog",
      data: {
        tryAndBuy: this.tryAndBuy(),
      },
    });
  }

  /** Móvil internacional: texto de días de prueba (misma lógica que paywall-payment-mobile) */
  get internationalMobileTrialDaysText(): string {
    return this.tryAndBuy()?.active ? `${this.tryAndBuy()?.days ?? 0}` : "x";
  }

  get isTryAndBuyActive(): boolean {
    return !!this.tryAndBuy()?.active;
  }

  /** "Leer más" hasta que se desplieguen los ítems extra */
  get shouldShowReadMoreInternational(): boolean {
    return !this.showAllBenefitsInternational();
  }

  /** Tras expandir, "Cómo funciona" solo si hay try & buy activo */
  get shouldShowHowItWorksAfterExpandInternational(): boolean {
    return this.isTryAndBuyActive && this.showAllBenefitsInternational();
  }

  onInternationalMobileReadMoreClick(): void {
    if (!this.showAllBenefitsInternational()) {
      this.showAllBenefitsInternational.set(true);
      return;
    }
    if (this.isTryAndBuyActive) {
      this.openHowItWorksModal();
    }
  }

  closeSheet() {
    this.modalService.closeBottomSheets();
  }

  get internationalCardMethod(): PaymentMethod[] {
    return [PAYMENT_CARD];
  }

  private startTranslationObserver(): void {
    const root = document.querySelector(".paywall-container");
    if (!root) {
      window.setTimeout(() => this.startTranslationObserver(), 120);
      return;
    }

    this.stopTranslationObserver();
    this.hasTriggeredObserverRetranslate = false;
    this.mutationObserver = new MutationObserver(() => {
      if (this.hasTriggeredObserverRetranslate) return;

      if (this.mutationDebounceId) {
        window.clearTimeout(this.mutationDebounceId);
      }
      this.mutationDebounceId = window.setTimeout(() => {
        if (this.hasTriggeredObserverRetranslate) return;
        this.hasTriggeredObserverRetranslate = true;
        this.weglotLanguageService.forceRetranslateCurrentView();
        this.stopTranslationObserver();
      }, 180);
    });

    this.mutationObserver.observe(root, {
      childList: true,
      subtree: true,
      characterData: false,
    });

    // Evita costo permanente: observar solo durante la fase de render inicial.
    this.observerStopId = window.setTimeout(() => this.stopTranslationObserver(), 5000);
  }

  private stopTranslationObserver(): void {
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }
    if (this.mutationDebounceId) {
      window.clearTimeout(this.mutationDebounceId);
      this.mutationDebounceId = null;
    }
    if (this.observerStopId) {
      window.clearTimeout(this.observerStopId);
      this.observerStopId = null;
    }
  }

  private scheduleTranslationFallbackReload(): void {
    this.translationFallbackTimerId = window.setTimeout(() => {
      const currentLang = (window.Weglot?.getCurrentLang?.() || "").toLowerCase();
      const originalLang =
        (
          window.Weglot?.options?.language_from ||
          window.Weglot?.options?.originalLanguage ||
          "es"
        ).toLowerCase();

      if (!currentLang || currentLang === originalLang) return;

      const paywallTextStillInOriginal = !!document.querySelector(
        ".paywall-container h1, .paywall-container p, .paywall-container button"
      ) && /estás en el lugar correcto|leer más|continuar|cómo funciona/i.test(
        document.body.innerText || ""
      );

      if (!paywallTextStillInOriginal) return;

      const reloadKey = `wg_paywall_reload_${currentLang}_${window.location.pathname}`;
      if (sessionStorage.getItem(reloadKey) === "1") return;

      sessionStorage.setItem(reloadKey, "1");
      window.location.reload();
    }, 1800);
  }
}
