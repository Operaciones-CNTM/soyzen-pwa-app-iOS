import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { OnboardingPageComponent } from '../onboarding.page';
import { OnboardingStateService } from '../services/onboarding-state.service';
import { OnboardingApiService } from '../services/onboarding-api.service';

/**
 * Guard que marca el onboarding como ABANDONADO cuando el usuario
 * sale de la ruta /onboarding sin haberlo completado.
 *
 * No bloquea la navegación: el cambio de estado es best-effort.
 */
export const onboardingExitGuard: CanDeactivateFn<OnboardingPageComponent> = (
  _component,
  _currentRoute,
  _currentState,
  _nextState,
) => {
  const onboardingState = inject(OnboardingStateService);
  const onboardingApi = inject(OnboardingApiService);

  const onboardingId = onboardingState.onboardingId();
  const sessionId = onboardingState.uuidSession();
  const isCompleted = !!onboardingState.completionSummary();

  // Si no hay onboarding o ya está completado, no hacemos nada especial.
  if (!onboardingId || isCompleted) {
    return true;
  }

  // Lanzamos la llamada de salida pero no bloqueamos la navegación.
  onboardingApi.exit(onboardingId, sessionId).subscribe({
    next: () => {
      // Opcionalmente podríamos limpiar algo de estado aquí,
      // pero no es necesario para marcar el onboarding como abandonado.
    },
    error: () => {
      // Ignoramos errores al marcar como abandonado.
    },
  });

  return true;
};