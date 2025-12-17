import {
  Injectable,
  isDevMode,
  ApplicationRef,
  createComponent,
  EnvironmentInjector,
  ComponentRef,
} from "@angular/core";
import { SwUpdate, VersionReadyEvent } from "@angular/service-worker";
import { Platform } from "@angular/cdk/platform";
import { filter, first } from "rxjs/operators";
import { BehaviorSubject, concat, interval } from "rxjs";
import { UpdateNotificationComponent } from "../components/update-notification/update-notification.component";

export interface PwaInstallabilityState {
  canInstall: boolean;
  isInstalled: boolean;
  supportsInstallation: boolean;
  platform: {
    isAndroid: boolean;
    isIOS: boolean;
    isDesktop: boolean;
    isMobile: boolean;
  };
}

@Injectable({
  providedIn: "root",
})
export class PwaImprovedService {
  private deferredPrompt: any = null;
  private installabilityState = new BehaviorSubject<PwaInstallabilityState>(
    this.getInitialState()
  );

  public installabilityState$ = this.installabilityState.asObservable();

  constructor(
    private swUpdate: SwUpdate,
    private platform: Platform,
    private appRef: ApplicationRef,
    private injector: EnvironmentInjector
  ) {
    this.initializeService();
    if (!isDevMode() && this.swUpdate.isEnabled) {
      this.setupAutoUpdates();
    }
  }

  /**
   * Configura las actualizaciones automáticas
   */
  private setupAutoUpdates(): void {
    // Verificar actualizaciones periódicamente
    const appIsStable$ = this.appRef.isStable.pipe(
      first((isStable) => isStable === true)
    );
    const everySixHours$ = interval(6 * 60 * 60 * 1000);
    const everySixHoursOnceAppIsStable$ = concat(appIsStable$, everySixHours$);

    everySixHoursOnceAppIsStable$.subscribe(() => {
      this.swUpdate.checkForUpdate();
    });

    // Aplicar actualizaciones con animación suave cuando estén disponibles
    this.swUpdate.versionUpdates
      .pipe(
        filter((evt): evt is VersionReadyEvent => evt.type === "VERSION_READY")
      )
      .subscribe(() => {
        this.applyUpdateWithAnimation();
      });
  }

  /**
   * Aplica la actualización con una animación suave
   */
  private applyUpdateWithAnimation(): void {
    this.swUpdate.activateUpdate().then(() => {
      // Crear el componente de notificación
      const componentRef = this.createUpdateNotification();

      // Esperar 2.5 segundos (duración de la animación) antes de recargar
      setTimeout(() => {
        // Destruir el componente
        if (componentRef) {
          componentRef.destroy();
        }
        // Recargar la página después de la animación
        window.location.reload();
      }, 3500);
    });
  }

  /**
   * Crea y muestra el componente de notificación de actualización
   */
  private createUpdateNotification(): ComponentRef<UpdateNotificationComponent> | null {
    try {
      // Crear el componente dinámicamente
      const componentRef = createComponent(UpdateNotificationComponent, {
        environmentInjector: this.injector,
      });

      // Adjuntar el componente a la aplicación
      this.appRef.attachView(componentRef.hostView);

      // Obtener el elemento DOM del componente
      const domElem = (componentRef.hostView as any)
        .rootNodes[0] as HTMLElement;

      // Agregar el elemento al body
      document.body.appendChild(domElem);

      return componentRef;
    } catch (error) {
      console.error("Error creating update notification:", error);
      return null;
    }
  }

  /**
   * Inicializa el servicio PWA
   */
  private initializeService(): void {
    // Capturar el evento beforeinstallprompt
    window.addEventListener("beforeinstallprompt", (e: any) => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.updateInstallabilityState();
    });

    // Escuchar cuando la app es instalada
    window.addEventListener("appinstalled", () => {
      this.deferredPrompt = null;
      // Marcar como instalada en localStorage
      localStorage.setItem("pwa-installed", "true");
      this.updateInstallabilityState();
    });

    // Actualizar estado inicial
    this.updateInstallabilityState();
  }

  /**
   * Obtiene el estado inicial de la PWA
   */
  private getInitialState(): PwaInstallabilityState {
    return {
      canInstall: false,
      isInstalled: this.isInstalled(),
      supportsInstallation: this.supportsInstallation(),
      platform: this.getPlatformInfo(),
    };
  }

  /**
   * Actualiza el estado de instalabilidad
   */
  private updateInstallabilityState(): void {
    const state: PwaInstallabilityState = {
      canInstall: this.canInstall(),
      isInstalled: this.isInstalled(),
      supportsInstallation: this.supportsInstallation(),
      platform: this.getPlatformInfo(),
    };

    this.installabilityState.next(state);
  }

  /**
   * Verifica si la app está instalada como PWA
   */
  isInstalled(): boolean {
    // Para iOS Safari
    if (this.platform.IOS) {
      // 1. Verificar si está ejecutándose en modo standalone
      if ((window.navigator as any).standalone === true) {
        // Marcar como instalada la primera vez que se detecta
        localStorage.setItem("pwa-installed", "true");
        return true;
      }

      // 2. Verificar localStorage - para detección persistente en iOS
      if (localStorage.getItem("pwa-installed") === "true") {
        return true;
      }

      // 3. Verificar si viene con parámetros de home screen
      if (
        window.location.search.includes("utm_source=homescreen") ||
        window.location.search.includes("source=pwa") ||
        window.location.search.includes("standalone=true")
      ) {
        localStorage.setItem("pwa-installed", "true");
        return true;
      }
    }

    // Para web y algunas implementaciones móviles
    if (window.matchMedia("(display-mode: standalone)").matches) {
      localStorage.setItem("pwa-installed", "true");
      return true;
    }

    // Para Android Chrome - verificar múltiples indicadores
    if (this.platform.ANDROID) {
      // 1. Verificar si el user agent indica que es una PWA instalada
      const userAgent = window.navigator.userAgent;
      if (userAgent.includes("wv") && userAgent.includes("Chrome")) {
        // WebView puede indicar PWA instalada
        localStorage.setItem("pwa-installed", "true");
        return true;
      }

      // 2. Verificar el referrer - si viene de android-app:// es PWA instalada
      if (document.referrer.startsWith("android-app://")) {
        localStorage.setItem("pwa-installed", "true");
        return true;
      }

      // 3. Verificar si la app fue lanzada desde home screen
      if (
        window.location.search.includes("utm_source=homescreen") ||
        window.location.search.includes("source=pwa")
      ) {
        localStorage.setItem("pwa-installed", "true");
        return true;
      }

      // 4. Verificar localStorage para instalación previa
      if (localStorage.getItem("pwa-installed") === "true") {
        return true;
      }
    }

    return false;
  }

  /**
   * Verifica si el dispositivo puede instalar PWAs
   */
  canInstall(): boolean {
    if (this.isInstalled()) {
      return false;
    }

    // Para Android/Chrome, verificar si hay deferredPrompt disponible
    if (this.platform.ANDROID) {
      return !!this.deferredPrompt;
    }

    // Para iOS, siempre permitir mostrar instrucciones manuales
    if (this.platform.IOS) {
      return true;
    }

    // Para desktop con navegadores compatibles
    return !!this.deferredPrompt;
  }

  /**
   * Verifica si el dispositivo soporta instalación de PWAs
   */
  supportsInstallation(): boolean {
    // iOS soporta instalación manual
    if (this.platform.IOS) {
      return true;
    }

    // Android con Chrome soporta instalación automática
    if (this.platform.ANDROID) {
      return true;
    }

    // Desktop browsers que soportan beforeinstallprompt
    return "BeforeInstallPromptEvent" in window || !!this.deferredPrompt;
  }

  /**
   * Obtiene información de la plataforma
   */
  private getPlatformInfo() {
    const isDesktop =
      !this.platform.ANDROID && !this.platform.IOS && window.innerWidth > 768;

    return {
      isAndroid: this.platform.ANDROID,
      isIOS: this.platform.IOS,
      isDesktop,
      isMobile: this.platform.ANDROID || this.platform.IOS,
    };
  }

  /**
   * Muestra el prompt de instalación nativo
   */
  async showInstallPrompt(): Promise<boolean> {
    if (!this.deferredPrompt) {
      return false;
    }

    try {
      await this.deferredPrompt.prompt();
      const { outcome } = await this.deferredPrompt.userChoice;

      if (outcome === "accepted") {
        this.deferredPrompt = null;
        // Marcar como instalada en localStorage para futuras detecciones
        localStorage.setItem("pwa-installed", "true");
        this.updateInstallabilityState();
        return true;
      } else {
        return false;
      }
    } catch (error) {
      console.error("Error showing install prompt:", error);
      return false;
    }
  }

  /**
   * Fuerza una actualización del estado (útil para debugging)
   */
  forceStateUpdate(): void {
    this.updateInstallabilityState();
  }

  /**
   * Marcar manualmente como instalada (útil para iOS cuando el usuario sigue las instrucciones)
   */
  markAsInstalled(): void {
    localStorage.setItem("pwa-installed", "true");
    this.updateInstallabilityState();
  }

  /**
   * Resetear estado de instalación (útil para testing)
   */
  resetInstallationState(): void {
    localStorage.removeItem("pwa-installed");
    this.updateInstallabilityState();
  }

  /**
   * Getter para obtener el estado actual de instalabilidad
   */
  getCurrentState(): PwaInstallabilityState {
    return this.installabilityState.value;
  }
}
