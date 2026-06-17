import { inject } from "@angular/core";
import { Router, type CanActivateFn } from "@angular/router";

export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const token = localStorage.getItem("token");

  if (token) {
    return true;
  }

  if (state.url.startsWith("/eliminar-cuenta")) {
    return router.createUrlTree(["/auth/login"]);
  }

  // Si no hay token, redirigimos a la raíz
  return router.createUrlTree(["/"]);
};

export const unauthGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const token = localStorage.getItem("token");
  const urlTreeReturn = router.createUrlTree(["/home"]);

  if (!!!token) {
    return true;
  } else {
    return urlTreeReturn;
  }
};
