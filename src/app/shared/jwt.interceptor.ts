import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { UserServiceService } from './services/userService.service';
import { tap, catchError, throwError, switchMap } from 'rxjs';
import { AuthService } from './services/auth.service';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const authToken = localStorage.getItem('token');
  
  // Si no hay token, asegurar que el rol sea 'guest'
  if (!authToken) {
    localStorage.setItem('role', 'guest');
  } else {
    // Si hay token, mantener el rol actual o establecer 'guest' si no existe
    const role = localStorage.getItem('role') || 'guest';
    localStorage.setItem('role', role);
  }

  const token = authToken
    ? req.clone({ setHeaders: { Authorization: `Bearer ${authToken}` } })
    : req.clone({});

  // Evitar bucle infinito: no verificar en peticiones al endpoint auth/user
  if (authToken && req.url && !req.url.includes('auth/user')) {
    // Realizar la petición original
    return next(token).pipe(
      // Al finalizar cada petición, verificar el tier del usuario
      tap(event => {
        if (event instanceof HttpResponse) {
          const responseHeaders = event.headers;
          // Verificar información del usuario después de cada respuesta exitosa
          const userInfoObservable = authService.getUserInfo();
          if (userInfoObservable) {
            userInfoObservable.subscribe();
          }
        }
      }),
      catchError((err: any) => {
        if (err instanceof HttpErrorResponse) {
          if (err.status === 401) {
            console.error('Unauthorized request:', err);
            // Si hay error 401, establecer rol como 'guest'
            localStorage.setItem('role', 'guest');
          } else {
            console.error('HTTP error:', err);
          }
        } else {
          console.error('An error occurred:', err);
        }
        return throwError(() => err);
      })
    );
  }

  // Para peticiones al endpoint auth/user o sin token
  return next(token).pipe(
    tap(event => {
      if (event instanceof HttpResponse) {
        const responseHeaders = event.headers;
        const customHeaderValue = responseHeaders.get('X-Tier-Status');
      }
    }),
    catchError((err: any) => {
      if (err instanceof HttpErrorResponse) {
        if (err.status === 401) {
          console.error('Unauthorized request:', err);
          // Si hay error 401, establecer rol como 'guest'
          localStorage.setItem('role', 'guest');
        } else {
          console.error('HTTP error:', err);
        }
      } else {
        console.error('An error occurred:', err);
      }
      return throwError(() => err);
    })
  );
};
