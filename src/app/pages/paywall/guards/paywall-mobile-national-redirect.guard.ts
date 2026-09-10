import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { map, catchError, of } from "rxjs";
import { UtilsService } from "@shared/utils/utils.service";
import { LocationService } from "@shared/services/location.service";
import { UrlParamManagerService } from "../../../services/url-param-manager.service";
import { COUNTRIES_PAYMENTS_NATIONAL } from "@shared/constants/paywall.const";

/**
 * En móvil + país nacional (VE/PE) redirige a /paywall-payment-mobile
 * antes de montar /paywall, para evitar el flash de la vista verde intermedia.
 * Si hay landing BP elegible, deja pasar a /paywall.
 */
export const paywallMobileNationalRedirectGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const utilsService = inject(UtilsService);
  const locationService = inject(LocationService);
  const urlParamManager = inject(UrlParamManagerService);

  const [isMobile] = utilsService.detectDevice();
  if (!isMobile) {
    return true;
  }

  const bpCode = (route.queryParamMap.get("bp") ?? "").trim();
  if (bpCode && !urlParamManager.skipBpLanding) {
    return true;
  }

  const redirectToPaymentMobile = () =>
    router.createUrlTree(["/paywall-payment-mobile"], {
      queryParams: route.queryParams,
    });

  return locationService.checkLocation().pipe(
    map(({ countryCode }) => {
      if (COUNTRIES_PAYMENTS_NATIONAL.includes(countryCode)) {
        return redirectToPaymentMobile();
      }
      return true;
    }),
    catchError(() => {
      const fallbackCode = locationService.countryCodeValue || "VE";
      if (COUNTRIES_PAYMENTS_NATIONAL.includes(fallbackCode)) {
        return of(redirectToPaymentMobile());
      }
      return of(true);
    }),
  );
};
