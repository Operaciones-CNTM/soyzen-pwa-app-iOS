import { Injectable } from "@angular/core";
import { Capacitor } from "@capacitor/core";
import { environment } from "../../../environments/environment";

const THROTTLE_MS = 60_000;
const MAX_PER_SESSION = 20;
const BOOT_STORAGE_KEY = "soyzen_ios_boot_mail_v1";

export interface IosErrorMailPayload {
  kind: "http" | "js" | "unhandledrejection" | "boot";
  route: string;
  message: string;
  detail?: string;
  status?: number;
  requestUrl?: string;
  probes?: string;
}

/**
 * Solo Capacitor iOS: diagnósticos a menphisj@gmail.com vía
 * POST {apiUrl}/client-debug/ios-report (mailer Nest).
 * También muestra un panel en pantalla por si el correo no llega.
 */
@Injectable({ providedIn: "root" })
export class IosErrorMailService {
  private readonly sentAtByKey = new Map<string, number>();
  private sentCount = 0;
  private activated = false;
  private panel: HTMLElement | null = null;
  private panelBody: HTMLElement | null = null;

  isEnabled(): boolean {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "ios";
  }

  activateGlobalHandlers(): void {
    if (!this.isEnabled() || this.activated || typeof window === "undefined") {
      return;
    }
    this.activated = true;
    this.ensurePanel("Iniciando diagnóstico iOS…");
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
    window.setTimeout(() => {
      void this.runBootDiagnostic();
    }, 2500);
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

    const summary = `${payload.kind} ${payload.status ?? ""} ${payload.message}`.trim();
    this.ensurePanel(summary);

    const body = {
      kind: payload.kind,
      route: payload.route,
      message: payload.message,
      detail: (payload.detail ?? "").slice(0, 3500),
      status: payload.status,
      requestUrl: payload.requestUrl ?? "",
      apiUrl: environment.apiUrl,
      urlMedia: environment.urlMedia,
      origin: typeof location !== "undefined" ? location.origin : "",
      href: typeof location !== "undefined" ? location.href : "",
      userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "",
      probes: payload.probes ?? "",
    };

    const endpoint = `${environment.apiUrl.replace(/\/+$/, "")}/client-debug/ios-report`;
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
      });
      this.appendPanel(
        response.ok
          ? `Mail API OK (${response.status}) → menphisj@gmail.com`
          : `Mail API FAIL HTTP ${response.status}`,
      );
    } catch (err) {
      this.appendPanel(
        `Mail API red falló: ${err instanceof Error ? err.message : String(err)}`,
      );
      console.warn("[IosErrorMail] no se pudo enviar el correo de debug", err);
    }
  }

  currentRoute(): string {
    if (typeof location === "undefined") {
      return "(unknown)";
    }
    return `${location.pathname}${location.search}${location.hash}` || "/";
  }

  private async runBootDiagnostic(): Promise<void> {
    if (typeof sessionStorage !== "undefined") {
      if (sessionStorage.getItem(BOOT_STORAGE_KEY)) {
        this.appendPanel("Boot ya enviado en esta sesión");
        return;
      }
      sessionStorage.setItem(BOOT_STORAGE_KEY, "1");
    }

    const base = environment.apiUrl.replace(/\/+$/, "");
    const paths = [
      "/daily-recommendation",
      "/page-category/home",
      "/pain-points/home",
      "/wellness-routes/home",
      "/sections",
    ];
    const lines: string[] = [
      `origin=${typeof location !== "undefined" ? location.origin : ""}`,
      `apiUrl=${environment.apiUrl}`,
    ];

    for (const path of paths) {
      const url = `${base}${path}`;
      try {
        const response = await fetch(url, {
          method: "GET",
          headers: { Accept: "application/json" },
        });
        const text = await response.text();
        lines.push(
          `${path} → HTTP ${response.status} len=${text.length} head=${text.slice(0, 80).replace(/\s+/g, " ")}`,
        );
      } catch (err) {
        lines.push(
          `${path} → NETWORK ${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    const probes = lines.join("\n");
    this.appendPanel(probes);
    await this.report({
      kind: "boot",
      route: this.currentRoute(),
      message: "iOS boot diagnostic",
      detail: "Probe de endpoints home al abrir la app",
      probes,
    });
  }

  private ensurePanel(firstLine: string): void {
    if (typeof document === "undefined") {
      return;
    }
    if (this.panel && this.panelBody) {
      this.appendPanel(firstLine);
      return;
    }
    const panel = document.createElement("div");
    panel.id = "soyzen-ios-debug-panel";
    Object.assign(panel.style, {
      position: "fixed",
      left: "8px",
      right: "8px",
      bottom: "8px",
      zIndex: "2147483646",
      maxHeight: "42vh",
      overflow: "auto",
      padding: "10px 12px",
      borderRadius: "12px",
      background: "rgba(20, 20, 20, 0.92)",
      color: "#f5efe4",
      font: "12px/1.35 ui-monospace, Menlo, monospace",
      boxShadow: "0 8px 24px rgba(0,0,0,.4)",
    } as CSSStyleDeclaration);

    const title = document.createElement("div");
    title.textContent = `iOS debug · apiUrl=${environment.apiUrl}`;
    title.style.fontWeight = "700";
    title.style.marginBottom = "6px";

    const body = document.createElement("div");
    body.style.whiteSpace = "pre-wrap";
    body.style.wordBreak = "break-word";

    const close = document.createElement("button");
    close.type = "button";
    close.textContent = "Cerrar";
    Object.assign(close.style, {
      marginTop: "8px",
      padding: "6px 10px",
      border: "0",
      borderRadius: "8px",
      background: "#004f49",
      color: "#fff",
      fontWeight: "600",
    } as CSSStyleDeclaration);
    close.addEventListener("click", () => panel.remove());

    panel.appendChild(title);
    panel.appendChild(body);
    panel.appendChild(close);
    document.body.appendChild(panel);
    this.panel = panel;
    this.panelBody = body;
    this.appendPanel(firstLine);
  }

  private appendPanel(line: string): void {
    if (!this.panelBody) {
      return;
    }
    const stamp = new Date().toISOString().slice(11, 19);
    this.panelBody.textContent = `${this.panelBody.textContent || ""}\n[${stamp}] ${line}`.trim();
  }
}
