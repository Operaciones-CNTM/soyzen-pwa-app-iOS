import { Routes } from '@angular/router';
import { onboardingExitGuard } from './guards/onboarding-exit.guard';

export const onboardingRoutes: Routes = [
  {
    path: 'onboarding',
    canDeactivate: [onboardingExitGuard],
    loadComponent: () => import('./onboarding.page').then(m => m.OnboardingPageComponent),
  },
];
