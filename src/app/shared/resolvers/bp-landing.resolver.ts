import { inject } from '@angular/core';
import { ResolveFn, Router } from '@angular/router';
import { of, switchMap } from 'rxjs';
import { BpService } from '../services/bp.service';
import { BpResolveResponse } from '../interfaces/bp.interface';

function navigateStandardPaywall(
  router: Router,
  code: string,
  isPaywallRoute: boolean,
): void {
  if (isPaywallRoute) {
    return;
  }
  router.navigate(['/paywall'], {
    queryParams: { bp: code },
  });
}

export const bpLandingResolver: ResolveFn<BpResolveResponse | null> = (
  route,
) => {
  const router = inject(Router);
  const bpService = inject(BpService);
  const code = (route.queryParamMap.get('bp') ?? '').trim().toUpperCase();

  if (!code) {
    return of(null);
  }

  const isPaywallRoute = route.routeConfig?.path === 'paywall';

  return bpService.resolve(code).pipe(
    switchMap((res) => {
      if (!bpService.isEligible(res)) {
        navigateStandardPaywall(router, code, isPaywallRoute);
        return of(null);
      }
      return of(res);
    }),
  );
};
