import { Routes } from '@angular/router';

export const onboardingRoutes: Routes = [
  {
    path: 'onboarding',
    loadComponent: () => import('./onboarding.page').then(m => m.OnboardingPageComponent),
  },
];