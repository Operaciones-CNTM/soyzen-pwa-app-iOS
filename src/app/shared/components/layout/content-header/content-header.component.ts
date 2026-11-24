import { ChangeDetectionStrategy, Component, computed, HostListener, inject, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { RoleService } from "../../../../services/role.service";
import { Roles } from "@shared/services/auth.service";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { SubscriptionNavigationService } from "@shared/services/subscription-navigation.service";
import { HeadbandComponent } from "../../../../pages/home/header/components/headband/headband.component";
import { SessionManagementComponent } from "../../../../pages/home/header/components/session-management/session-management.component";
import { LanguageSwitcherComponent } from "../../language-switcher/language-switcher.component";

/**
 * Chrome progresivo del diseño Home, sin montar su hero.
 * Solo se utiliza en Contenido no disponible: el header global no cambia.
 * Reutiliza cintillo, idiomas, sesión y navegación comercial existentes.
 */
@Component({
  selector: "app-content-header",
  standalone: true,
  imports: [RouterLink, HeadbandComponent, LanguageSwitcherComponent, SessionManagementComponent],
  templateUrl: "./content-header.component.html",
  styleUrl: "./content-header.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContentHeaderComponent {
  private readonly roleService = inject(RoleService);
  private readonly tryAndBuyService = inject(TryAndBuyService);
  private readonly subscriptionNavigation = inject(SubscriptionNavigationService);
  private readonly tryAndBuy = toSignal(this.tryAndBuyService.tryAndBuy$);

  readonly isMobile = signal(window.innerWidth <= 768);
  readonly isSubscriber = computed(() => this.roleService.roleSignal() === Roles.SUBSCRIBE);
  readonly isGuest = computed(() => {
    const role = this.roleService.roleSignal();
    return !role || role === Roles.GUEST;
  });
  readonly ctaLabel = computed(() => this.tryAndBuy()?.active ? "Prueba gratis" : "Suscribirme");

  @HostListener("window:resize")
  onResize(): void {
    this.isMobile.set(window.innerWidth <= 768);
  }

  goToSubscription(): void {
    this.subscriptionNavigation.navigateToSubscription();
  }
}
