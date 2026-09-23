import { Component, OnInit, signal, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { PaywallFooterComponent } from '../paywall/components/paywall-footer/paywall-footer.component';
import { PaywallPaymentComponent, PaymentMethod } from '../paywall/components/paywall-payment/paywall-payment.component';
import { PaywallPlansSheetComponent } from './paywall-plans-sheet/paywall-plans-sheet.component';
import { MatIconModule } from '@angular/material/icon';
import { UtilsService } from '@shared/utils/utils.service';
import { ConfigGlobalDto } from '@shared/interfaces/config-global.interface';
import { ModalService } from '@shared/services/modal.service';
import { PAYMENT_METHODS, PAYMENT_METHODS_PE } from '@shared/constants/paywall.const';
import { PaywallResolverData } from '../paywall/resolvers/paywall.resolver';
import { PaywallHowItWorksModalComponent } from '../paywall/components/paywall-how-it-works-modal/paywall-how-it-works-modal.component';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';

@Component({
  selector: 'app-paywall-payment-mobile',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    PaywallPaymentComponent,
    PaywallFooterComponent,
    MatBottomSheetModule
  ],
  templateUrl: './paywall-payment-mobile.component.html',
  styleUrls: ['./paywall-payment-mobile.component.scss']
})
export class PaywallPaymentMobileComponent implements OnInit {
  isMobile = signal(true);
  selectedPaymentMethod = signal<PaymentMethod | null>(null);
  selectedPlan = signal<any>(null);
  tryAndBuy = signal<ConfigGlobalDto | undefined | null>(null);
  paymentMethods = signal<PaymentMethod[]>(PAYMENT_METHODS);
  plans = signal<any[]>([]);
  isPE = signal(false);
  showAllBenefits = signal(false);
  languageMenuOpen = signal(false);
  // Servicios inyectados
  private router = inject(Router);
  private activatedRoute = inject(ActivatedRoute);
  private modalService = inject(ModalService);
  private utilsService = inject(UtilsService);
  private weglotLanguageService = inject(WeglotLanguageService);
  readonly currentLanguage = this.weglotLanguageService.currentLanguage;
  readonly availableLanguages = this.weglotLanguageService.availableLanguages;

   @HostListener("window:resize", ["$event"])
    onResize() {
      const [isMobile] = this.utilsService.detectDevice();
      this.isMobile.set(isMobile);
  
      if (!this.isMobile()) {
        this.router.navigate(['/paywall']);
      }
  }

  ngOnInit(): void {
    this.weglotLanguageService.init();
    // Obtener datos del resolver
    const resolverData: PaywallResolverData =
          this.activatedRoute.snapshot.data["data"];
    this.plans.set(resolverData.stripeProducts);
    this.tryAndBuy.set(resolverData.tryAndBuy);
    this.isPE.set(resolverData.countryCode === "PE");
    this.paymentMethods.set(this.isPE() ? PAYMENT_METHODS_PE : PAYMENT_METHODS);
    // Recuperar el plan seleccionado del localStorage
    const planData = localStorage.getItem('selectedPlan');
    if (planData) {
      this.selectedPlan.set(JSON.parse(planData));
    }
  }

  onPaymentMethodSelected(method: PaymentMethod): void {
    this.selectedPaymentMethod.set(method);
  }

  onContinue(): void {
    const selectedPaymentMethod = this.selectedPaymentMethod();
    if (selectedPaymentMethod) {
      // Redirección según el operador móvil seleccionado
      if (selectedPaymentMethod.type === 'mobile') {
        this.router.navigate([selectedPaymentMethod.url]);
      } else if (selectedPaymentMethod.id === 'card') {
        // Abrir el bottom sheet para seleccionar plan
        this.openPlansSheet();
      }
    }
  }

  openPlansSheet(): void {
    const bottomSheetRef = this.modalService.openBottomSheet(PaywallPlansSheetComponent, {
      data: { 
        paymentMethod: this.selectedPaymentMethod(),
        resolverData: {
          stripeProducts: this.plans(),
          tryAndBuy: this.tryAndBuy(),
          selectedPlan: this.selectedPlan(),
        }
      },
      panelClass: 'custom-bottom-sheet',
      hasBackdrop: true,
      disableClose: false
    });
    
    bottomSheetRef.afterDismissed().subscribe((result: any) => {
      if (result) {
        // El usuario seleccionó un plan y continuó
        this.selectedPlan.set(result);
        this.router.navigate(["/paywall-register"]);
      }
    });
  }

  onBackClick(): void {
    if(this.tryAndBuy()?.active){
      this.router.navigate(['/paywall']);
    } else {
      // Volver a la página anterior (planes)
      this.router.navigate(['/paywall']);
    }
  }

  onClose(): void {
    // Navegar a la página de inicio
    this.router.navigate(['/home']);
  }

  toggleLanguageMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.languageMenuOpen.update((isOpen) => !isOpen);
  }

  selectLanguage(language: string, event: MouseEvent): void {
    event.stopPropagation();
    this.languageMenuOpen.set(false);
    void this.weglotLanguageService.switchLanguage(language);
  }

  getLanguageLabel(language: string): string {
    return this.weglotLanguageService.getLanguageLabel(language);
  }
  
  onTermsClick(): void {
    this.modalService.openTermsAndConditions({
      panelClass: 'custom-bottom-sheet'
    });
  }

  get trialDaysText(): string {
    return this.tryAndBuy()?.active ? `${this.tryAndBuy()?.days || 0}` : 'x';
  }

  get isTryAndBuyActive(): boolean {
    return !!this.tryAndBuy()?.active;
  }

  get shouldShowReadMore(): boolean {
    return !this.showAllBenefits();
  }

  get shouldShowHowItWorksAfterExpand(): boolean {
    return this.isTryAndBuyActive && this.showAllBenefits();
  }

  onReadMoreClick(): void {
    if (!this.showAllBenefits()) {
      this.showAllBenefits.set(true);
      return;
    }
    if (!this.isTryAndBuyActive) {
      return;
    }
    this.modalService.openCustomModal(PaywallHowItWorksModalComponent, {
      width: "343px",
      maxWidth: "95vw",
      height: "auto",
      panelClass: "how-it-works-modal-dialog",
      data: {
        tryAndBuy: this.tryAndBuy(),
      },
    });
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.languageMenuOpen.set(false);
  }
}

