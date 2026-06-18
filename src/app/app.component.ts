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
import { IconService } from "./services/icon.service";
import { filter } from "rxjs/operators";
import { UrlParamManagerService } from "./services/url-param-manager.service";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";
import { EventCatcherService } from "@shared/services/event-catcher.service";
import { PushNotificationService } from "./services/push-notification.service";
import packageJson from "../../package.json";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [RouterOutlet, CommonModule, PwaNotificationComponent],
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
  private readonly weglotLanguageService = inject(WeglotLanguageService);
  // Warm up public IP rxResource at boot so analytics events don't fire with 'pending'.
  private readonly eventCatcherService = inject(EventCatcherService);
  private readonly pushService = inject(PushNotificationService);
  // public width = 0;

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

  ngOnInit() {
    this.weglotLanguageService.init();
    this.pushService.initialize();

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

  /*ngOnInit() {
    // Detectar tamaño de pantalla para responsive design
    this.width = window.innerWidth;
    window.addEventListener("resize", () => {
      this.width = window.innerWidth;
    });
    // Escuchar cada vez que se navega a una nueva ruta
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        // Hacer la consulta cada vez que se navegue
        this.tryAndBuyService.loadTryAndBuyConfig();
      });
  } */

  /* ngAfterViewInit() {
    this.registerServiceWorker();
  } */

  registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker
          .register("/clevertap_sw.js")
          .then()
          .catch((err) => {
            console.error("Service Worker registration failed: ", err);
          });
      });
    }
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
}
