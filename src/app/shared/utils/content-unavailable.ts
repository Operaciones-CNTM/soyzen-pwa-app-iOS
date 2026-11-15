import { HttpErrorResponse } from "@angular/common/http";
import { Router } from "@angular/router";

/** Código con que la API responde (403) un contenido bloqueado en el país del usuario. */
export const CONTENT_UNAVAILABLE_IN_REGION = "CONTENT_UNAVAILABLE_IN_REGION";

/** Ruta interna de la pantalla "Contenido no disponible" (dentro del layout base). */
export const CONTENT_UNAVAILABLE_ROUTE = ["/home", "contenido-no-disponible"];

/** Indica si el error es el de un contenido bloqueado en el país del usuario. */
export function isContentUnavailableInRegion(error: unknown): boolean {
  if (!(error instanceof HttpErrorResponse) || error.status !== 403) return false;
  return error.error?.code === CONTENT_UNAVAILABLE_IN_REGION;
}

/**
 * Muestra "Contenido no disponible" sin cambiar la URL: el usuario sigue en el
 * enlace del contenido y, al recargar, la API vuelve a decidir.
 */
export function showContentUnavailable(router: Router): Promise<boolean> {
  return router.navigate(CONTENT_UNAVAILABLE_ROUTE, { skipLocationChange: true });
}
