import { Component, CUSTOM_ELEMENTS_SCHEMA, inject, OnInit } from "@angular/core";
import { Router, RouterOutlet, NavigationEnd } from "@angular/router";
import { UserServiceService } from "@shared/services/userService.service";
import { CommonModule } from "@angular/common";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { ClickTrackingService } from "@shared/services/click-tracking.service";
import { PwaNotificationComponent } from "@shared/components/pwa-notification/pwa-notification.component";
import { IconService } from "./services/icon.service";
import { filter } from "rxjs/operators";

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
  public servicioAuth = inject(UserServiceService);
  private tryAndBuyService = inject(TryAndBuyService);
  private clickTrackingService = inject(ClickTrackingService);
  private router = inject(Router);
  // public width = 0;

  constructor(private readonly iconService: IconService) {
    // Registrar todos los íconos SVG
    this.iconService.registerIcons();

    // Configurar el servicio de Auth
    const role = localStorage.getItem("role");
    if (!role) {
      localStorage.setItem("role", "guest");
    }
  }
  
  ngOnInit() {
    // Escuchar cambios de navegación para limpiar click_id si es necesario
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event) => {
        // Verificar si estamos fuera del flujo de paywall y limpiar si es necesario
        const navigationEvent = event as NavigationEnd;
        this.clickTrackingService.checkRouteAndCleanup(navigationEvent.urlAfterRedirects);
      });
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
}
