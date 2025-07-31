import { Routes } from '@angular/router';

export const errorRoutes: Routes = [
  {
    path: '404',
    loadComponent: () => import('./not-found/not-found.component').then(m => m.NotFoundComponent)
  },
  {
    path: 'not-found',
    redirectTo: '404',
    pathMatch: 'full'
  }
];
