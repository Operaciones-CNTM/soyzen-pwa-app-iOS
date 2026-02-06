import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { AuthService } from "@services/auth.service";
import { catchError, map, of } from "rxjs";
import { MatSnackBar } from "@angular/material/snack-bar";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const validateTokenGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const snackBar = inject(MatSnackBar);
  const token = route.queryParamMap.get("token");

  if (!token) {
    snackBar.open("No hay token de recuperación", "Cerrar", {
      duration: 5000,
      horizontalPosition: "left",
      verticalPosition: "bottom",
      panelClass: ["snack-red"],
    });
    router.navigate(["/home"]);
    return false;
  }

  return authService.validateResetToken(token).pipe(
    map(() => {
      authService.isTokenExpired.set(false);
      return true;
    }),
    catchError(() => {
      authService.isTokenExpired.set(true);
      return of(true);
    })
  );
};
