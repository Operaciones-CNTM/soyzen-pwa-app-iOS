import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  OnInit,
} from "@angular/core";
import {
  Router,
  RouterOutlet,
  NavigationEnd,
  ActivatedRoute,
  NavigationStart,
  UrlTree,
} from "@angular/router";
import { UserServiceService } from "@shared/services/userService.service";
import { CommonModule } from "@angular/common";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { ClickTrackingService } from "@shared/services/click-tracking.service";
import { PwaNotificationComponent } from "@shared/components/pwa-notification/pwa-notification.component";
import { PushPermissionPromptComponent } from "@shared/components/push-permission-prompt/push-permission-prompt.component";
import { IconService } from "./services/icon.service";
import { filter } from "rxjs/operators";
import { UrlParamManagerService, normalizeBpCode } from "./services/url-param-manager.service";
import { BpService } from "@shared/services/bp.service";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";
import { ContentFeaturesLoaderService } from "@shared/services/content-features-loader.service";
import { PushNotificationService } from "./services/push-notification.service";
import { Capacitor } from "@capacitor/core";
import packageJson from "../../package.json";
import { IosErrorMailService } from "@shared/services/ios-error-mail.service";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [
    RouterOutlet,
    CommonModule,
    PwaNotificationComponent,
    PushPermissionPromptComponent,
  ],
  templateUrl: "./app.component.html",
  styleUrl: "./app.component.scss",
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class AppComponent implements OnInit {
  title = "soyZen";
  public readonly servicioAuth = inject(UserServiceService);
  private readonly tryAndBuyService = inject(TryAndBuyService);
  private readonly clickTrackingService = inject(ClickTrackingService);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly urlParamManagerService = inject(UrlParamManagerService);
  private readonly bpService = inject(BpService);
  private readonly weglotLanguageService = inject(WeglotLanguageService);
  private readonly pushService = inject(PushNotificationService);
  private readonly contentFeaturesLoader = inject(ContentFeaturesLoaderService);
  private readonly iosErrorMail = inject(IosErrorMailService);

  constructor(private readonly iconService: IconService) {
    console.info(`Versión ${packageJson.version}`);
    // Registrar todos los íconos SVG
    this.iconService.registerIcons();

    // Configurar el servicio de Auth
    const role = localStorage.getItem("role");
    if (!role) {
      localStorage.setItem("role", "guest");
    }
  }

  async ngOnInit() {
    this.iosErrorMail.activateGlobalHandlers();
    this.applyCapacitorPlatformClasses();
    this.contentFeaturesLoader.load().subscribe((isLocalizationEnabled) => {
      if (isLocalizationEnabled) {
        this.weglotLanguageService.init();
      } else {
        this.weglotLanguageService.showOriginalLanguage();
      }
    });
    await this.pushService.initialize();
    const role = localStorage.getItem("role");
    if (localStorage.getItem("token") && role && role !== "guest") {
      this.pushService.getUserToken();
    }

    // Escuchar cambios de navegación para limpiar click_id si es necesario
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe((event) => {
        // Verificar si estamos fuera del flujo de paywall y limpiar si es necesario
        const navigationEvent = event as NavigationEnd;
        this.clickTrackingService.checkRouteAndCleanup(
          navigationEvent.urlAfterRedirects,
        );
      });

    this.parameterBP();
  }

  /**
   * Marca el body para CSS de safe-area en APK/iOS (edge-to-edge).
   */
  private applyCapacitorPlatformClasses(): void {
    if (typeof document === "undefined" || !Capacitor.isNativePlatform()) {
      return;
    }
    document.body.classList.add("capacitor-native");
    document.body.classList.add(`capacitor-${Capacitor.getPlatform()}`);
  }

  requestNotificationPermission() {
    if ("Notification" in window) {
      Notification.requestPermission().then();
    }
  }

  showNotificationPrompt() {
    // Esta función se puede llamar desde la UI para pedir permisos
    this.requestNotificationPermission();
  }

  // Getter para exponer el observable del servicio
  public get tryAndBuy$() {
    return this.tryAndBuyService.tryAndBuy$;
  }

  /**
   * Gestiona el parámetro 'bp' en la URL para preservarlo durante la navegación.
   */
  private parameterBP(): void {
    this.activatedRoute.queryParams.subscribe((params) => {
      const bpFromUrl = params["bp"];
      if (bpFromUrl) {
        this.urlParamManagerService.bp = bpFromUrl;
        this.tryRedirectToBpPaywall(bpFromUrl);
      }
    });

    this.router.events
      .pipe(filter((event) => event instanceof NavigationStart))
      .subscribe((event: any) => {
        const bpToPreserve = this.urlParamManagerService.bp;

        if (bpToPreserve) {
          const targetUrlTree: UrlTree = this.router.parseUrl(event.url);
          const bpInTargetUrl = targetUrlTree.queryParams["bp"];

          if (!bpInTargetUrl) {
            targetUrlTree.queryParams = {
              ...targetUrlTree.queryParams,
              bp: bpToPreserve,
            };

            this.router.navigateByUrl(targetUrlTree);
          }
        }
      });
  }

  private tryRedirectToBpPaywall(code: string): void {
    if (this.urlParamManagerService.wasPaywallShown()) {
      return;
    }
    const currentUrl = this.router.url;
    if (currentUrl.includes('/paywall')) {
      return;
    }
    this.bpService.resolve(code).subscribe((res) => {
      const normalized = normalizeBpCode(code);
      if (!normalized) {
        return;
      }
      if (this.bpService.isEligible(res)) {
        this.urlParamManagerService.markPaywallShown();
        this.router.navigate(['/paywall'], {
          queryParams: { bp: normalized },
        });
        return;
      }
      this.router.navigate(['/paywall'], {
        queryParams: { bp: normalized },
      });
    });
  }
}
