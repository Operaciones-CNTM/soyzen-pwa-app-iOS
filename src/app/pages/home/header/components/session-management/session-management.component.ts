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

  private readonly menuTrigger = viewChild(MatMenuTrigger);

  readonly isMobile = signal<boolean>(false);
  readonly tryAndBuy = toSignal(this.tryAndBuyService.tryAndBuy$);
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

  /** Solo dispara refuerzo Weglot si quedó pendiente tras cambiar idioma (no en cada apertura). */
  onGuestMenuOpened(): void {
    this.weglotLanguageService.notifyMatMenuOverlayOpened();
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

  openAlertSubscribe() {
    this.modalService.openManageSubscriptionModal();
  }

  logout(): void {
    // Limpiar la sesión y redirigir al home (el AuthService ya maneja la navegación)
    this.authService.logout();
    this.userLogout.emit();
  }
}
