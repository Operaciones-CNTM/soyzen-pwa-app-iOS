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
  ElementRef,
  HostListener,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { RouterModule } from "@angular/router";
import { RoleService } from "../../../../services/role.service";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { toSignal } from "@angular/core/rxjs-interop";
import { OnboardingStateService } from "../../../onboarding/services/onboarding-state.service";
import { SubscriptionNavigationService } from "@shared/services/subscription-navigation.service";
import { LanguageSwitcherComponent } from "@shared/components/language-switcher/language-switcher.component";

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
  imports: [CommonModule, RouterModule, LanguageSwitcherComponent],
  templateUrl: "./welcome-banner.component.html",
  styleUrls: [
    "./welcome-banner.component.scss",
    "./welcome-banner-mobile.component.scss",
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class WelcomeBannerComponent implements OnInit {
  readonly roleService = inject(RoleService);
  readonly utilsService = inject(UtilsService);
  private readonly tryAndBuyService = inject(TryAndBuyService);
  private readonly onboardingStateService = inject(OnboardingStateService);
  private readonly subscriptionNavigationService = inject(
    SubscriptionNavigationService,
  );
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  readonly tryAndBuy = toSignal(this.tryAndBuyService.tryAndBuy$);
  readonly isMobile = signal<boolean>(false);
  /**
   * Desktop: false = overlay Figma 351:536 (logo blanco sobre video);
   * true = barra crema al scrollear fuera del hero.
   */
  readonly isDesktopHeroNavSolid = signal(false);
  readonly hasCompletedOnboarding =
    this.onboardingStateService.hasCompletedOnboardingSignal;

  /** Desktop poster / still (Figma hero video fill). */
  readonly heroImageSrc = "assets/images/welcome-banner/bg-hero-figma.png";

  /** Desktop hero loop. */
  readonly heroVideoSrc = "assets/videoHero/videoHero.mp4";

  readonly isTryAndBuyActive = computed(() => {
    return this.tryAndBuy()?.active ?? false;
  });

  readonly unsubscribedButtonText = computed(() => {
    return this.isTryAndBuyActive() ? "Prueba gratis" : "Suscribirme";
  });

  /** CTA del nav Figma 351:536 (mismo copy Try and Buy / Suscribirme). */
  readonly headerCtaText = computed(() => this.unsubscribedButtonText());

  readonly titleMessage = computed(() => {
    const currentTime = this.utilsService.getCurrentTime();
    const dayPeriod = this.utilsService.getDayPeriod(currentTime);
    return TITLES_MESSAGES[dayPeriod];
  });

  readonly subtitleMessage = computed(() => {
    const currentTime = this.utilsService.getCurrentTime();
    const dayPeriod = this.utilsService.getDayPeriod(currentTime);
    return SUBTITLES_MESSAGES[dayPeriod];
  });

  ngOnInit(): void {
    this.updateDeviceFlags();
    this.updateDesktopHeroNavSolid();
  }

  @HostListener("window:resize")
  onResize(): void {
    this.updateDeviceFlags();
    this.updateDesktopHeroNavSolid();
  }

  @HostListener("window:scroll")
  onScroll(): void {
    this.updateDesktopHeroNavSolid();
  }

  goToTryAndBuyOrPaywall(): void {
    this.subscriptionNavigationService.navigateToSubscription();
  }

  private updateDeviceFlags(): void {
    const [isMobile, isTablet] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile || isTablet);
  }

  private updateDesktopHeroNavSolid(): void {
    if (this.isMobile() || this.roleService.isSubscriber) {
      this.isDesktopHeroNavSolid.set(false);
      return;
    }
    const rect = this.hostRef.nativeElement.getBoundingClientRect();
    const headbandPx = 44;
    const navSolidHeightPx = 64;
    /* Solid cuando el fondo del hero ya no cubre el nav fixed */
    const solid = rect.bottom <= headbandPx + navSolidHeightPx + 8;
    this.isDesktopHeroNavSolid.set(solid);
  }
}
