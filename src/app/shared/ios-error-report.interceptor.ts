import { HttpErrorResponse, HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { catchError, throwError } from "rxjs";
import { IosErrorMailService } from "./services/ios-error-mail.service";
import { isSoyZenApiRequest } from "./utils/api-request";

/**
 * En iOS nativo reporta por correo fallos HTTP hacia la API SoyZen
 * (incluye status 0 típico de CORS / red bloqueada).
 */
export const iosErrorReportInterceptor: HttpInterceptorFn = (req, next) => {
  const mailer = inject(IosErrorMailService);
  if (
    !mailer.isEnabled() ||
    !isSoyZenApiRequest(req.url) ||
    req.url.includes("/client-debug/")
  ) {
    return next(req);
  }

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        const status = error.status;
        const corsHint =
          status === 0
            ? "Posible CORS, SSL, DNS o red bloqueada (status 0)."
            : "";
        void mailer.report({
          kind: "http",
          route: mailer.currentRoute(),
          message: error.message || `HTTP ${status}`,
          status,
          requestUrl: error.url || req.url,
          detail: [corsHint, safeBody(error)].filter(Boolean).join("\n"),
        });
      }
      return throwError(() => error);
    }),
  );
};

const safeBody = (error: HttpErrorResponse): string => {
  try {
    if (error.error == null) {
      return "";
    }
    if (typeof error.error === "string") {
      return error.error.slice(0, 1500);
    }
    return JSON.stringify(error.error).slice(0, 1500);
  } catch {
    return "";
  }
};
