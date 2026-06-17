
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, finalize, throwError } from 'rxjs';
import { AuthService, Roles } from './services/auth.service';
import { RoleService } from '../services/role.service';

/**
 * ==========================================================================================
 * NOTA TÉCNICA IMPORTANTE (DEUDA TÉCNICA / AJUSTE TEMPORAL)
 * ==========================================================================================
 * Contexto:
 * - Este interceptor tenía un comportamiento previo donde, por cada request exitosa distinta
 *   a `auth/user`, se disparaba una nueva consulta a `auth/user`.
 * - Ese enfoque se dejó así para reflejar cambios de suscripción hechos fuera de la plataforma
 *   (por ejemplo, desuscripción externa) y retirar beneficios premium lo antes posible.
 *
 * Problema del enfoque original:
 * - Genera demasiadas llamadas redundantes al backend (especialmente en la carga inicial,
 *   donde se disparan múltiples requests en paralelo).
 * - Aumenta latencia, ruido en red y costo operativo sin control de frecuencia.
 *
 * Qué se hizo aquí:
 * - Se mantiene la lógica heredada de "refrescar usuario desde el interceptor", PERO se
 *   incorpora un throttling de 60 segundos + control de request en curso.
 * - En términos prácticos: se consulta una primera vez y luego se evita repetir durante la
 *   ventana de tiempo, mitigando la tormenta de requests.
 *
 * IMPORTANTE:
 * - Esto NO es la solución correcta de arquitectura. Es una mitigación de corto plazo para
 *   reducir impacto mientras se mantiene compatibilidad con el comportamiento existente.
 * - Debe considerarse explícitamente como parche temporal.
 *
 * Dirección recomendada (solución correcta a futuro):
 * - Centralizar la sincronización de estado de suscripción/rol en un mecanismo dedicado
 *   (ej. refresh controlado por eventos de auth, polling planificado con backoff o push desde
 *   backend/websocket), evitando acoplarlo al ciclo de TODAS las requests HTTP.
 * - Separar claramente: interceptor para concerns de transporte/autorización, y un servicio
 *   de estado de sesión/suscripción para consistencia de negocio.
 */
const USER_INFO_REFRESH_INTERVAL_MS = 60 * 1000;
let lastUserInfoRefreshAt: number | null = null;
let isUserInfoRequestInFlight = false;

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const roleService = inject(RoleService);
  const authToken = localStorage.getItem('token');
  
  // Si no hay token, asegurar que el rol sea 'guest'
  if (!authToken) {
    roleService.role = Roles.GUEST;
  } else {
    // Si hay token, mantener el rol actual o establecer 'guest' si no existe
    const role = localStorage.getItem('role') || Roles.GUEST;
    roleService.role = role;
  }

  const token = authToken
    ? req.clone({ setHeaders: { Authorization: `Bearer ${authToken}` } })
    : req.clone({});

  const handleHttpError = (err: unknown) => {
    if (err instanceof HttpErrorResponse) {
      if (err.status === 401) {
        console.error('Unauthorized request:', err);
        // Si hay error 401, establecer rol como 'guest'
        authService.setGuestRoleAndClearLocalStorage();
        lastUserInfoRefreshAt = null;
        isUserInfoRequestInFlight = false;
      } else {
        console.error('HTTP error:', err);
      }
    } else {
      console.error('An error occurred:', err);
    }

    return throwError(() => err);
  };

  const isUserInfoEndpointRequest = req.url?.includes('auth/user');
  const isAccountDeletionRequest = req.url?.includes('account/deletion');
  const hasReachedRefreshWindow =
    lastUserInfoRefreshAt === null ||
    Date.now() - lastUserInfoRefreshAt >= USER_INFO_REFRESH_INTERVAL_MS;
  // Ajuste temporal: se conserva la estrategia heredada por request, pero limitada por tiempo.
  // Curita temporal: refrescar usuario por request (excepto auth/user), pero con ventana de tiempo.
  if (
    authToken &&
    !isUserInfoEndpointRequest &&
    !isAccountDeletionRequest &&
    !isUserInfoRequestInFlight &&
    hasReachedRefreshWindow
  ) {
    const userInfoObservable = authService.getUserInfo();

    if (userInfoObservable) {
      isUserInfoRequestInFlight = true;
      lastUserInfoRefreshAt = Date.now();
      userInfoObservable
        .pipe(
          finalize(() => {
            isUserInfoRequestInFlight = false;
          })
        )
        .subscribe();
    }
  }

  return next(token).pipe(catchError(handleHttpError));
};
