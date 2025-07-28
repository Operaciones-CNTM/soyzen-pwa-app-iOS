import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { map, catchError, take } from 'rxjs/operators';
import { TryAndBuyService } from '../../../shared/services/try-and-buy.service';
import { LocationService } from '../../../shared/services/location.service';
import { PaymentService } from '../../../shared/services/payment.service';
import { ConfigGlobalDto } from '../../../shared/interfaces/config-global.interface';

export interface PaywallResolverData {
  tryAndBuy: ConfigGlobalDto | undefined | null;
  isVenezuela: boolean;
  stripeProducts: any[];
}

export const paywallResolver: ResolveFn<PaywallResolverData> = () => {
  const tryAndBuyService = inject(TryAndBuyService);
  const locationService = inject(LocationService);
  const paymentService = inject(PaymentService);

  if (!tryAndBuyService.getCurrentState()) {
    tryAndBuyService.loadTryAndBuyConfig();
  }

  return forkJoin({
    locationData: locationService.refreshLocation().pipe(
      catchError(error => {
        console.error('Error al refrescar ubicación:', error);
        return of({ isVenezuela: locationService.isInVenezuela, countryName: locationService.countryName });
      })
    ),
    tryAndBuy: tryAndBuyService.tryAndBuy$.pipe(
      take(1),
      catchError(error => {
        console.error('Error al obtener tryAndBuy:', error);
        return of(null);
      })
    ),
    stripeProducts: paymentService.getStripeProducts().pipe(
      catchError(error => {
        console.error('Error al obtener productos de Stripe:', error);
        return of([]);
      })
    )
  }).pipe(
    map(result => ({
      tryAndBuy: result.tryAndBuy,
      isVenezuela: result.locationData.isVenezuela,
      stripeProducts: result.stripeProducts
    })),
    catchError(error => {
      console.error('Error en PaywallResolver:', error);
      // Devolver valores por defecto en caso de error
      return of({
        tryAndBuy: null,
        isVenezuela: true,
        stripeProducts: []
      });
    })
  );
};
