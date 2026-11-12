import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { ContentCountryService } from './services/content-country.service';
import { isSoyZenApiRequest } from './utils/api-request';

const CONTENT_COUNTRY_HEADER = 'x-context-country';

/**
 * Envía a la API el país ya resuelto por IP en `LocationService`.
 * Lee un valor en memoria: nunca dispara una consulta de geolocalización por petición.
 * Mientras no haya país resuelto (o si la detección falló) no se envía el header.
 */
export const contentCountryInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isSoyZenApiRequest(req.url)) {
    return next(req);
  }

  const country = inject(ContentCountryService).resolvedCountry();
  if (!country) {
    return next(req);
  }

  return next(req.clone({ setHeaders: { [CONTENT_COUNTRY_HEADER]: country } }));
};
