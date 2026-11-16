import { HttpErrorResponse } from "@angular/common/http";
import { Router } from "@angular/router";
import { Post, PostMediaType } from "@interfaces/post";
import { normalizeLanguageCode } from "./language";

/** Código con que la API responde (403) un contenido bloqueado en el país del usuario. */
export const CONTENT_UNAVAILABLE_IN_REGION = "CONTENT_UNAVAILABLE_IN_REGION";

/** Ruta interna de la pantalla "Contenido no disponible" (dentro del layout base). */
export const CONTENT_UNAVAILABLE_ROUTE = ["/home", "contenido-no-disponible"];

/** Por qué no se puede mostrar el contenido: bloqueado en el país o sin versión en el idioma. */
export type ContentUnavailableReason = "region" | "language";

/** Indica si el error es el de un contenido bloqueado en el país del usuario. */
export function isContentUnavailableInRegion(error: unknown): boolean {
  if (!(error instanceof HttpErrorResponse) || error.status !== 403) return false;
  return error.error?.code === CONTENT_UNAVAILABLE_IN_REGION;
}

/** Tipos cuyo contenido es el propio medio: no se puede traducir con Weglot. */
const MEDIA_TYPES: ReadonlySet<string> = new Set([PostMediaType.video, PostMediaType.audio]);

/**
 * Indica si un video o audio no tiene versión en el idioma de la página: la API
 * sirvió otro idioma (`resolvedLanguage`). Los blogs no cuentan, porque Weglot
 * traduce el texto original. Con el multilenguaje apagado o sin
 * `resolvedLanguage` no se decide nada.
 */
export function isMediaUnavailableInLanguage(
  post: Pick<Post, "postType" | "resolvedLanguage"> | null | undefined,
  pageLanguage: string | null | undefined,
  localizationEnabled: boolean,
): boolean {
  if (!localizationEnabled || !post) return false;
  if (!MEDIA_TYPES.has(post.postType?.name)) return false;
  const served = normalizeLanguageCode(post.resolvedLanguage)?.split("-")[0];
  const page = normalizeLanguageCode(pageLanguage)?.split("-")[0];
  return Boolean(served && page) && served !== page;
}

/**
 * Muestra "Contenido no disponible" sin cambiar la URL: el usuario sigue en el
 * enlace del contenido y, al recargar, la API vuelve a decidir.
 */
export function showContentUnavailable(
  router: Router,
  reason: ContentUnavailableReason = "region",
): Promise<boolean> {
  const route = reason === "language" ? [...CONTENT_UNAVAILABLE_ROUTE, "idioma"] : CONTENT_UNAVAILABLE_ROUTE;
  return router.navigate(route, { skipLocationChange: true });
}
