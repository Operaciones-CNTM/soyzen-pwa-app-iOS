import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { UserServiceService } from './services/userService.service';
import { tap, catchError, throwError } from 'rxjs';





export const jwtInterceptor: HttpInterceptorFn = (req, next) => {

  const role = localStorage.getItem('role') || 'guest';
  localStorage.setItem('role', role);

  const authToken = localStorage.getItem('token');
  const token = authToken
    ? req.clone({ setHeaders: { Authorization: `Bearer ${authToken}` } })
    : req.clone({});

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
