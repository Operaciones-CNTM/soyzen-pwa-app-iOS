import { UtilsService } from "./../../../shared/utils/utils.service";
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  HostListener,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { Roles } from "@services/auth.service";
import { HeadbandComponent } from "./components/headband/headband.component";
import { MenuComponent } from "./components/menu/menu.component";
import { SessionManagementComponent } from "./components/session-management/session-management.component";
import { MenuMobileComponent } from "./components/menu-mobile/menu-mobile.component";
import { NavigationEnd, Router, RouterLink } from "@angular/router";
import { filter, map } from "rxjs/operators";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";
import { LanguageSwitcherComponent } from "@shared/components/language-switcher/language-switcher.component";
import { RoleService } from "../../../services/role.service";
import { ExplorarService } from "../../explorar/services/explorar.service";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { SubscriptionNavigationService } from "@shared/services/subscription-navigation.service";

@Component({
  selector: "app-header",
  standalone: true,
  imports: [
    HeadbandComponent,
    MenuComponent,
    SessionManagementComponent,
    MenuMobileComponent,
    RouterLink,
    LanguageSwitcherComponent
],
  templateUrl: "./header.component.html",
  styleUrls: ["./header.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    "[class.app-header--explorar]": "isExplorarPage()",
    "[class.app-header--explorar-mobile]": "isExplorarPage() && isMobile()",
    "[class.app-header--profile-logo-only]": "isProfileLogoOnly()",
    "[class.app-header--figma-nav]": "showFigmaNav()",
  },
})
export default class HeaderComponent implements OnInit, AfterViewInit {
  private readonly utilsService = inject(UtilsService);
  private readonly weglotLanguageService = inject(WeglotLanguageService);
  private readonly router = inject(Router);
  private readonly roleService = inject(RoleService);
  private readonly explorarService = inject(ExplorarService);
  private readonly tryAndBuyService = inject(TryAndBuyService);
  private readonly subscriptionNavigationService = inject(SubscriptionNavigationService);

  private readonly tryAndBuy = toSignal(this.tryAndBuyService.tryAndBuy$);

  readonly role = signal<string | null>(localStorage.getItem("role"));
  /** Título centrado en Explorar: categoría activa o "Explorar". */
  readonly explorarPageTitle = this.explorarService.pageTitle;
  readonly isMobile = signal<boolean>(false);
  readonly headerScrolled = signal<boolean>(false);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  readonly isExplorarPage = computed(() =>
    this.explorarService.isExplorarChromeUrl(this.currentUrl() ?? ""),
  );

  /** Perfil (registrado/suscrito): header solo con logo → home. */
  readonly isProfilePage = computed(() => {
    const url = (this.currentUrl() ?? "").split("?")[0];
    return url === "/profile" || url.endsWith("/profile");
  });

  readonly isProfileLogoOnly = computed(() => {
    if (!this.isProfilePage()) {
      return false;
    }
    const role = this.roleService.roleSignal();
    return role === Roles.REGISTER || role === Roles.SUBSCRIBE;
  });

  /** Logo plano Figma 1739:1913 en perfil móvil; resto conserva assets actuales. */
  readonly profileHeaderLogoSrc = computed(() => {
    if (this.isExplorarPage()) {
      return "/assets/images/explorar/logo-soyzen-explorar.png";
    }
    if (this.isProfileLogoOnly() && this.isMobile()) {
      return "/assets/images/logo-soyzen-profile-mobile.svg";
    }
    return "/assets/images/logozen.svg";
  });

  /**
   * Cintillo solo para invitados/registrados.
   * Suscriptor (Figma 758:4190): sin cintillo, header crema + título Explorar.
   * Perfil logo-only: sin cintillo (Figma 1739:1741 / AC cerrar sesión).
   */
  readonly showHeadband = computed(
    () =>
      this.roleService.roleSignal() !== Roles.SUBSCRIBE &&
      !this.isProfileLogoOnly(),
  );

  /**
   * Invitado y registrado fuera de Explorar (Figma 2706:7581 / 2731:8159,
   * 2447:2901): logo, Ingresar (solo invitado), CTA y globo; sin menú,
   * hamburguesa ni ícono de usuario. Navegación en la barra inferior.
   */
  readonly showFigmaNav = computed(
    () => this.showHeadband() && !this.isExplorarPage(),
  );

  readonly isGuest = computed(() => this.roleService.roleSignal() === Roles.GUEST);

  readonly ctaText = computed(() =>
    this.tryAndBuy()?.active ? "Prueba gratis" : "Suscribirme",
  );

  ngOnInit() {
    this.onResize();
  }

  goToSubscription(): void {
    this.subscriptionNavigationService.navigateToSubscription();
  }

  ngAfterViewInit() {
    this.weglotLanguageService.init();
  }

  @HostListener("window:resize")
  onResize() {
    const [isMobile, isTablet] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile || isTablet || window.innerWidth <= 768);
  }

  @HostListener('window:scroll')
  onWindowScroll() {
    this.headerScrolled.set(window.pageYOffset > 0);
  }

  get isGuestOrRegistered(): boolean {
    return this.showHeadband();
  }

  logout(): void {
    this.role.set(this.roleService.role);
  }
}
