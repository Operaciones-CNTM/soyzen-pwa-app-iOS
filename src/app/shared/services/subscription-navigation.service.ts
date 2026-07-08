import { Injectable, inject } from "@angular/core";
import { Router } from "@angular/router";
import { DigitelNetworkService } from "./digitel-network.service";
import { UtilsService } from "@shared/utils/utils.service";

@Injectable({
  providedIn: "root",
})
export class SubscriptionNavigationService {
  private readonly router = inject(Router);
  private readonly digitelNetworkService = inject(DigitelNetworkService);
  private readonly utilsService = inject(UtilsService);

  navigateToSubscription(): void {
    const [isMobile] = this.utilsService.detectDevice();
    if (this.digitelNetworkService.shouldRedirectToDigitelSubscription(isMobile)) {
      this.router.navigate([this.digitelNetworkService.getDigitelSubscriptionRoute()]);
      return;
    }
    this.router.navigate(["/paywall"]);
  }
}
