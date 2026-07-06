import { Injectable, inject } from "@angular/core";
import {
  ActivatedRouteSnapshot,
  CanActivate,
  GuardResult,
  MaybeAsync,
  RouterStateSnapshot,
} from "@angular/router";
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
    const msisdn = this.digitelNetworkService.resolveMsisdn(route);
    if (msisdn) {
      this.digitelNetworkService.storeMsisdn(msisdn);
      this.authService.userLogin(msisdn, true);
      return true;
    }
    if (this.digitelNetworkService.hasAttemptedCapture()) {
      return true;
    }
    this.digitelNetworkService.redirectToOperatorCapture();
    return false;
  }
}
