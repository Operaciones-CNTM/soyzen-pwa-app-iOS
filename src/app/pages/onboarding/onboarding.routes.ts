import { Routes } from '@angular/router';
import { onboardingExitGuard } from './guards/onboarding-exit.guard';
import { DigitelRedirectGuard } from '@shared/guards/digitel-redirect.guard';

export const onboardingRoutes: Routes = [
  {
    path: 'onboarding',
    canActivate: [DigitelRedirectGuard],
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
