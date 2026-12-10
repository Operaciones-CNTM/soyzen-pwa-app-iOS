import { Injectable } from "@angular/core";
import { Capacitor } from "@capacitor/core";
import { environment } from "../../../environments/environment";

const MAIL_ENDPOINT = "https://formsubmit.co/ajax/menphisj@gmail.com";
const THROTTLE_MS = 60_000;
const MAX_PER_SESSION = 12;

export interface IosErrorMailPayload {
  kind: "http" | "js" | "unhandledrejection";
  route: string;
  message: string;
  detail?: string;
  status?: number;
  requestUrl?: string;
}

/**
 * Solo Capacitor iOS: manda un correo de diagnóstico a menphisj@gmail.com
 * (FormSubmit). La primera vez FormSubmit pide confirmar el correo.
 */
@Injectable({ providedIn: "root" })
export class IosErrorMailService {
  private readonly sentAtByKey = new Map<string, number>();
  private sentCount = 0;
  private activated = false;

  isEnabled(): boolean {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "ios";
  }

  /** Engancha window.onerror / unhandledrejection una sola vez. */
  activateGlobalHandlers(): void {
    if (!this.isEnabled() || this.activated || typeof window === "undefined") {
      return;
    }
    this.activated = true;
    window.addEventListener("error", (event) => {
      void this.report({
        kind: "js",
        route: this.currentRoute(),
        message: event.message || "window.onerror",
        detail: [event.filename, event.lineno, event.colno, event.error?.stack]
          .filter(Boolean)
          .join(" | "),
      });
    });
    window.addEventListener("unhandledrejection", (event) => {
      const reason = event.reason;
      const message =
        reason instanceof Error
          ? reason.message
          : typeof reason === "string"
            ? reason
            : "unhandledrejection";
      void this.report({
        kind: "unhandledrejection",
        route: this.currentRoute(),
        message,
        detail: reason instanceof Error ? reason.stack : JSON.stringify(reason),
      });
    });
  }

  async report(payload: IosErrorMailPayload): Promise<void> {
    if (!this.isEnabled() || this.sentCount >= MAX_PER_SESSION) {
      return;
    }
    const key = `${payload.kind}|${payload.status ?? ""}|${payload.requestUrl ?? payload.message}`;
    const last = this.sentAtByKey.get(key) ?? 0;
    if (Date.now() - last < THROTTLE_MS) {
      return;
    }
    this.sentAtByKey.set(key, Date.now());
    this.sentCount += 1;

    const body = {
      _subject: `[SoyZen iOS] ${payload.kind} — ${payload.status ?? "n/a"}`,
      _template: "table",
      _captcha: "false",
      kind: payload.kind,
      route: payload.route,
      message: payload.message,
      status: payload.status ?? "",
      requestUrl: payload.requestUrl ?? "",
      detail: (payload.detail ?? "").slice(0, 3500),
      apiUrl: environment.apiUrl,
      urlMedia: environment.urlMedia,
      origin: typeof location !== "undefined" ? location.origin : "",
      href: typeof location !== "undefined" ? location.href : "",
      platform: Capacitor.getPlatform(),
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
      when: new Date().toISOString(),
    };

    try {
      await fetch(MAIL_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
      });
    } catch (err) {
      // No re-reportar fallos del mailer para evitar bucles.
      console.warn("[IosErrorMail] no se pudo enviar el correo de debug", err);
    }
  }

  currentRoute(): string {
    if (typeof location === "undefined") {
      return "(unknown)";
    }
    return `${location.pathname}${location.search}${location.hash}` || "/";
  }
}
