import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { OnboardingStateService } from '../services/onboarding-state.service';

export const onboardingStartedGuard: CanActivateFn = () => {
  const router = inject(Router);
  const onboardingState = inject(OnboardingStateService);

  const onboardingId = onboardingState.onboardingId();

  if (onboardingId) {
    return true;
  }

  // Si no hay onboarding iniciado, redirigimos al home por defecto.
  return router.parseUrl('/home');
};