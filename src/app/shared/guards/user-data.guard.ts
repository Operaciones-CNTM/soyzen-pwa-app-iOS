import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '@shared/services/auth.service';
import { SubscriptionProcessorService } from '@shared/services/subscription-processor.service';
import { catchError, map, of, take, switchMap } from 'rxjs';

export const userDataGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const subscriptionProcessor = inject(SubscriptionProcessorService);

  const redireccion = route.data['redireccionSiFalla'] || '/paywall-pay-stripe';
  const redireccionSiFalla = route.data['redireccionSiFalla'];

  const user$ = authService.getUser() ?? of(true);

  return user$.pipe(
    take(1),
    switchMap(user => {
      const tokenValue = localStorage.getItem('token');
      const hasGuestEmail = user?.email?.includes('@soyzenguest.com') || false;
      const firstname = user.firstname || '';
      const lastname = user.lastname || '';

      // Si falta información, permitir el acceso al componente de registro
      if (!tokenValue || hasGuestEmail || !firstname || !lastname) {
        return of(true);
      }

      // Si el usuario tiene datos completos, usar el servicio centralizado
      return processSubscriptionWithService(
        subscriptionProcessor, 
        router, 
        user, 
        redireccion, 
        redireccionSiFalla
      );
    }),
    catchError(() => {
      return of(redireccionSiFalla ? router.parseUrl(redireccionSiFalla) : true);
    })
  );
};

/**
 * Procesa la suscripción usando el servicio centralizado
 * cuando el usuario ya tiene datos completos
 */
function processSubscriptionWithService(
  subscriptionProcessor: SubscriptionProcessorService,
  router: Router,
  user: any,
  redireccion: string,
  redireccionSiFalla: string
) {
  const context = subscriptionProcessor.buildSubscriptionContext(user);
  
  const email = localStorage.getItem('email');
  if (email && email.includes('@soyzenguest.com')) {
    return of(true);
  }

  const config = {
    successRedirectUrl: redireccion,
    errorRedirectUrl: redireccionSiFalla
  };

  return subscriptionProcessor.processSubscription(context, undefined, config).pipe(
    map(result => {
      if (result.success && result.shouldRedirect && result.redirectUrl) {
        return router.parseUrl(result.redirectUrl);
      }
      
      if (result.error && result.redirectUrl) {
        return router.parseUrl(result.redirectUrl);
      }
      
      return true;
    })
  );
}
