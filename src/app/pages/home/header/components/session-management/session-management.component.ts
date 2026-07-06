import { NgTemplateOutlet } from "@angular/common";
import {
  Component,
  computed,
  HostListener,
  inject,
  OnInit,
  output,
  signal,
  viewChild,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { MAT_RIPPLE_GLOBAL_OPTIONS } from "@angular/material/core";
import { MatDividerModule } from "@angular/material/divider";
import { MatIconModule } from "@angular/material/icon";
import { MatMenuModule, MatMenuTrigger } from "@angular/material/menu";
import { RouterLink } from "@angular/router";
import { AuthService, Roles } from "@shared/services/auth.service";
import { ModalService } from "@shared/services/modal.service";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";
import { UtilsService } from "@shared/utils/utils.service";
import { SubscriptionNavigationService } from "@shared/services/subscription-navigation.service";

@Component({
  selector: "app-session-management",
  standalone: true,
  imports: [
    MatIconModule,
    MatDividerModule,
    MatMenuModule,
    RouterLink,
    NgTemplateOutlet,
  ],
  providers: [
    { provide: MAT_RIPPLE_GLOBAL_OPTIONS, useValue: { disabled: true } },
  ],
  templateUrl: "./session-management.component.html",
  styleUrl: "./session-management.component.scss",
})
export class SessionManagementComponent implements OnInit {
  readonly userLogout = output<void>();

  private readonly authService = inject(AuthService);
  private readonly utilsService = inject(UtilsService);
  private readonly modalService = inject(ModalService);
  private readonly tryAndBuyService = inject(TryAndBuyService);
  private readonly weglotLanguageService = inject(WeglotLanguageService);
  private readonly subscriptionNavigationService = inject(SubscriptionNavigationService);

  private readonly menuTrigger = viewChild(MatMenuTrigger);

  readonly isMobile = signal<boolean>(false);
  readonly tryAndBuy = toSignal(this.tryAndBuyService.tryAndBuy$);
  readonly currentLanguage = this.weglotLanguageService.currentLanguage;
  readonly role = computed<string | null>(
    () => this.authService.authData().role ?? localStorage.getItem("role"),
  );
  readonly name = computed<string | null>(() => {
    const user = this.authService.authData().userAuth;
    if (user) {
      return [user.firstname, user.lastname].filter(Boolean).join(" ");
    }
    return localStorage.getItem("name");
  });
  readonly email = computed<string | null>(
    () => this.authService.authData().userAuth?.email ?? localStorage.getItem("email"),
  );
  readonly phone = computed<string | null>(
    () => this.authService.authData().userAuth?.phone ?? localStorage.getItem("phone"),
  );

  ngOnInit() {
    this.onResize();
  }

  @HostListener("window:resize", ["$event"])
  onResize() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }

  @HostListener("window:scroll", ["$event"])
  onWindowScroll(): void {
    this.menuTrigger()?.closeMenu();
  }

  get isTryAndBuyActive(): boolean {
    return this.tryAndBuy()?.active || false;
  }

  get tryAndBuyDays(): number {
    return this.tryAndBuy()?.days || 0;
  }

  get isSubscribed(): boolean {
    return this.role() === Roles.SUBSCRIBE;
  }

  get isRegistered(): boolean {
    return this.role() === Roles.REGISTER;
  }

  get isGuest(): boolean {
    return this.role() === Roles.GUEST;
  }

  get emailOrPhone(): string {
    if (this.email() && !this.email()?.includes("@soyzenguest.com")) {
      return this.email() || "";
    }

    return this.phone() || "";
  }

  private get menuLang(): "es" | "en" | "ro" {
    const base = (this.currentLanguage() || "es").split("-")[0];
    if (base === "en" || base === "ro") return base;
    return "es";
  }

  private readonly menuCopy: Record<
    "es" | "en" | "ro",
    {
      signUp: string;
      signIn: string;
      mySubscription: string;
      profile: string;
      logout: string;
      subscribe: string;
      trialDays: (days: number) => string;
    }
  > = {
    es: {
      signUp: "Regístrate",
      signIn: "Iniciar sesión",
      mySubscription: "Mi suscripción",
      profile: "Mi perfil",
      logout: "Cerrar sesión",
      subscribe: "Suscríbete",
      trialDays: (days) => `Prueba gratis ${days} días`,
    },
    en: {
      signUp: "Sign up",
      signIn: "Sign in",
      mySubscription: "My subscription",
      profile: "My profile",
      logout: "Log out",
      subscribe: "Subscribe",
      trialDays: (days) => `${days}-day free trial`,
    },
    ro: {
      signUp: "Înregistrează-te",
      signIn: "Autentificare",
      mySubscription: "Abonamentul meu",
      profile: "Profilul meu",
      logout: "Deconectare",
      subscribe: "Abonează-te",
      trialDays: (days) => `Încearcă gratuit ${days} zile`,
    },
  };

  get signUpLabel(): string {
    return this.menuCopy[this.menuLang].signUp;
  }

  get signInLabel(): string {
    return this.menuCopy[this.menuLang].signIn;
  }

  get mySubscriptionLabel(): string {
    return this.menuCopy[this.menuLang].mySubscription;
  }

  get profileLabel(): string {
    return this.menuCopy[this.menuLang].profile;
  }

  get logoutLabel(): string {
    return this.menuCopy[this.menuLang].logout;
  }

  get subscriptionLabel(): string {
    return this.menuCopy[this.menuLang].subscribe;
  }

  get trialDaysLabel(): string {
    return this.menuCopy[this.menuLang].trialDays(this.tryAndBuyDays);
  }

  openAlertSubscribe() {
    this.modalService.openManageSubscriptionModal();
  }

  navigateToSubscription(): void {
    this.subscriptionNavigationService.navigateToSubscription();
  }

  logout(): void {
    // Limpiar la sesión y redirigir al home (el AuthService ya maneja la navegación)
    this.authService.logout();
    this.userLogout.emit();
  }
}
