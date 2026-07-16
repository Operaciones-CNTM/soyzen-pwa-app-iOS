import { Injectable, inject } from "@angular/core";
import {
  ActivatedRouteSnapshot,
  CanActivate,
  GuardResult,
  MaybeAsync,
  RouterStateSnapshot,
} from "@angular/router";
import { Capacitor } from "@capacitor/core";
import { AuthService } from "@services/auth.service";
import {
  DigitelNetworkService,
} from "@shared/services/digitel-network.service";

@Injectable({
  providedIn: "root",
})
export class DigitelRedirectGuard implements CanActivate {
  private readonly authService = inject(AuthService);
  private readonly digitelNetworkService = inject(DigitelNetworkService);

  canActivate(
    route: ActivatedRouteSnapshot,
    _state: RouterStateSnapshot
  ): MaybeAsync<GuardResult> {
    if (typeof window === "undefined") {
      return true;
    }
    // El flujo HE de Digitel solo aplica al navegador web.
    // En Capacitor (android/ios) evita redirecciones raras al abrir la app.
    if (Capacitor.getPlatform() !== "web") {
      return true;
    }
    // Fuera de móvil no tiene sentido intentar captura HE.
    if (!this.isMobile()) {
      return true;
    }
    if (this.digitelNetworkService.attemptHeAutoLogin(this.authService, route)) {
      return true;
    }
    if (this.digitelNetworkService.shouldRedirectToHeCapture(route)) {
      void this.digitelNetworkService.redirectToOperatorCapture();
      return false;
    }
    if (!this.digitelNetworkService.getHeParam(route)) {
      console.info("[Digitel HE] Sin captura HE en esta visita", {
        attempted: this.digitelNetworkService.hasAttemptedCapture(),
        canRetryHeCapture: this.digitelNetworkService.canRetryHeCapture(),
        isLikelyOnWifi: this.digitelNetworkService.isLikelyOnWifi(),
        storedMsisdn: this.digitelNetworkService.getStoredMsisdn(),
        url: window.location.href,
      });
    }
    return true;
  }

  private isMobile(): boolean {
    return this.digitelNetworkService.isMobileDevice();
  }
}
