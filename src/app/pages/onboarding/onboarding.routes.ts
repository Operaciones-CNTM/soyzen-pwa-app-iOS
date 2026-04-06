import { Routes } from '@angular/router';
import { onboardingExitGuard } from './guards/onboarding-exit.guard';

export const onboardingRoutes: Routes = [
  {
    path: 'onboarding',
    canDeactivate: [onboardingExitGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./onboarding.page').then((m) => m.OnboardingPageComponent),
      },
      {
        path: 'success',
        loadComponent: () =>
          import('./onboarding.page').then((m) => m.OnboardingPageComponent),
      },
    ],
  },
];
