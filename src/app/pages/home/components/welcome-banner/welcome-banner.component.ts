import {
  DayPeriod,
  UtilsService,
} from "./../../../../shared/utils/utils.service";
import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  HostListener,
  inject,
  signal,
} from "@angular/core";
import { Router, RouterModule } from "@angular/router";
import { RoleService } from "../../../../services/role.service";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { toSignal } from "@angular/core/rxjs-interop";
import { OnboardingStateService } from "../../../onboarding/services/onboarding-state.service";
import { SubscriptionNavigationService } from "@shared/services/subscription-navigation.service";

/**
 * Diccionario de mensajes
 */
const TITLES_MESSAGES: Record<DayPeriod, string> = {
  MORNING: "Inicia tu día con calma",
  AFTERNOON: "Respira, fluye y equilibra tu tarde",
  NIGHT: "Desconecta y despide el día con gratitud.",
};

/**
 * Diccionario de mensajes
 */
const SUBTITLES_MESSAGES: Record<DayPeriod, string> = {
  MORNING: "Establece tu intención de hoy antes de que el mundo acelere",
  AFTERNOON: "Un momento para pausar, retomar fuerzas y seguir con intención",
  NIGHT: "Dale a tu mente el descanso que merece",
};

@Component({
  selector: "app-welcome-banner",
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: "./welcome-banner.component.html",
  styleUrls: [
    "./welcome-banner.component.scss",
    "./welcome-banner-mobile.component.scss",
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class WelcomeBannerComponent {
  private readonly router = inject(Router);
  readonly roleService = inject(RoleService);
  readonly utilsService = inject(UtilsService);
  private readonly tryAndBuyService = inject(TryAndBuyService);
  private readonly onboardingStateService = inject(OnboardingStateService);
  private readonly subscriptionNavigationService = inject(SubscriptionNavigationService);

  readonly tryAndBuy = toSignal(this.tryAndBuyService.tryAndBuy$);
  readonly isMobile = signal<boolean>(false);
  readonly hasCompletedOnboarding =
    this.onboardingStateService.hasCompletedOnboardingSignal;

  readonly isTryAndBuyActive = computed(() => {
    return this.tryAndBuy()?.active ?? false;
  });
  readonly unsubscribedButtonText = computed(() => {
    if (!this.isTryAndBuyActive()) {
      return "Suscribirme";
    }

    const daysLeft = this.tryAndBuy()?.days ?? 0;
    const singularOrPlural = daysLeft === 1 ? "día" : "días";
    return `Prueba ${daysLeft} ${singularOrPlural} gratis`;
  });
  readonly titleMessage = computed(() => {
    if (!this.hasCompletedOnboarding()) {
      return "Tu bienestar empieza ahora";
    }

    const currentTime = this.utilsService.getCurrentTime();
    const dayPeriod = this.utilsService.getDayPeriod(currentTime);
    return TITLES_MESSAGES[dayPeriod];
  });

  readonly subtitleMessage = computed(() => {
    if (!this.hasCompletedOnboarding()) {
      return "Pequeños hábitos logran grandes cambios";
    }

    const currentTime = this.utilsService.getCurrentTime();
    const dayPeriod = this.utilsService.getDayPeriod(currentTime);
    return SUBTITLES_MESSAGES[dayPeriod];
  });

  @HostListener("window:resize")
  onResize(): void {
    const [isMobile, isTable] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile || isTable);
  }

  goToTryAndBuyOrPaywall(): void {
    this.subscriptionNavigationService.navigateToSubscription();
  }
}
