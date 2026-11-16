import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { WeglotLanguageService } from './services/weglot-language.service';
import { isSoyZenApiRequest } from './utils/api-request';

const CONTENT_LANGUAGE_HEADER = 'x-context-language';

/** `en` → `en`, `pt-br` → `pt-BR`, `es-419` → `es-419`. */
export const toContentLanguageTag = (language: string): string => {
  const [primary, ...subtags] = language.trim().replace(/_/g, '-').split('-');
  const formatted = subtags.map((subtag) => {
    if (/^[a-z]{2}$/i.test(subtag)) return subtag.toUpperCase();
    if (/^[a-z]{4}$/i.test(subtag)) return subtag.charAt(0).toUpperCase() + subtag.slice(1).toLowerCase();
    return subtag.toLowerCase();
  });
  return [primary.toLowerCase(), ...formatted].join('-');
};

/**
 * Envía a la API el idioma elegido explícitamente en el selector.
 * No espera a `GET /content-features`: al cambiar de idioma la página recarga y
 * pide el contenido antes de esa respuesta; sin el header, la API caería en el
 * idioma del navegador. Con el multilenguaje apagado la API ignora el header.
 * Sin elección explícita no se envía: la API debe poder caer en `Accept-Language`.
 * Solo aplica a la API de SoyZen; nunca a terceros (S3, Weglot, Stripe, Google...).
 */
export const contentLanguageInterceptor: HttpInterceptorFn = (req, next) => {
  if (!isSoyZenApiRequest(req.url)) {
    return next(req);
  }

  const explicitLanguage = inject(WeglotLanguageService).getExplicitLanguage();
  if (!explicitLanguage) {
    return next(req);
  }

  return next(
    req.clone({ setHeaders: { [CONTENT_LANGUAGE_HEADER]: toContentLanguageTag(explicitLanguage) } })
  );
};
