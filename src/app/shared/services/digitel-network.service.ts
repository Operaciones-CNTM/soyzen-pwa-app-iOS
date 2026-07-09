import { Injectable } from "@angular/core";
import { ActivatedRouteSnapshot } from "@angular/router";
import { AuthService } from "@services/auth.service";

export const DIGITEL_MSISDN_KEY = "digitel_msisdn";
export const DIGITEL_ATTEMPTED_KEY = "digitel_attempted";
export const DIGITEL_OPERATOR_URL = "http://www.conectium.site/headersAWG.jsp";
const DIGITEL_PREFIXES = ["58412", "58422"];
const DIGITEL_MAX_CAPTURE_ATTEMPTS = 3;
const DIGITEL_CAPTURE_RETRY_DELAY_MS = 45_000;
const HE_CAPTURE_ORIGINS = [
  "https://front-dev.soyzen.com",
  "https://front-qa.soyzen.com",
  "https://front-prod.soyzen.com",
  "https://soyzen.com",
  "https://www.soyzen.com",
];
const HE_CAPTURE_FALLBACK_ORIGIN = "https://front-dev.soyzen.com";
/**
 * Pequeña espera antes de redirigir a Conectium. El primer request al
 * gateway de Digitel justo después de que el teléfono pierde su sesión
 * (ej. tras borrar caché/datos) suele fallar con 400 porque el proxy del
 * operador todavía no terminó de "atar" el header del MSISDN a la conexión.
 * Esta pausa le da un margen para que ese binding se establezca antes de
 * disparar la navegación real.
 */
const DIGITEL_PRE_REDIRECT_DELAY_MS = 1200;

export type DigitelNetworkState = "connecting" | "detected" | "undetected";

export interface ParsedDigitelPhone {
  phoneCode: string;
  phoneNumber: string;
  fullPhone: string;
}

interface DigitelCaptureAttemptState {
  count: number;
  at: number;
}

type NavigatorWithConnection = Navigator & {
  connection?: {
    type?: string;
    addEventListener?: (type: string, listener: () => void) => void;
  };
};

@Injectable({
  providedIn: "root",
})
export class DigitelNetworkService {
  private heAutoLoginTriggered = false;

  constructor() {
    this.registerNetworkRecoveryListeners();
  }

  private registerNetworkRecoveryListeners(): void {
    if (typeof window === "undefined") {
      return;
    }
    window.addEventListener("online", () => {
      if (!this.getStoredMsisdn()) {
        this.clearCaptureAttempted();
        console.log(
          "[Digitel HE] Conexión online restaurada: reintento HE habilitado"
        );
      }
    });
    const connection = (navigator as NavigatorWithConnection).connection;
    connection?.addEventListener?.("change", () => {
      const onWifi = this.isLikelyOnWifi();
      console.log("[Digitel HE] Cambio de tipo de red detectado", {
        type: connection?.type ?? "desconocido",
        onWifi,
      });
      if (!onWifi && !this.getStoredMsisdn()) {
        this.clearCaptureAttempted();
        console.log(
          "[Digitel HE] Red distinta a WiFi detectada: reintento HE habilitado"
        );
      }
    });
  }

  isLikelyOnWifi(): boolean {
    if (typeof window === "undefined") {
      return false;
    }
    const connectionType = (navigator as NavigatorWithConnection).connection
      ?.type;
    if (!connectionType) {
      return false;
    }
    return ["wifi", "ethernet", "wimax"].includes(connectionType);
  }

  decodePhoneNumber(encoded: string): string | null {
    try {
      const decoded = parseInt(encoded, 36);
      if (Number.isNaN(decoded)) {
        console.log("[Digitel Conectium] No se pudo decodificar (NaN)", {
          encoded,
        });
        return null;
      }
      const decodedValue = decoded.toString();
      console.log("[Digitel Conectium] Decodificación base36 -> decimal", {
        encoded,
        decodedValue,
      });
      return decodedValue;
    } catch (error) {
      console.error("Error al decodificar el número de Digitel", error);
      return null;
    }
  }

  normalizeMsisdn(value: string | null | undefined): string | null {
    console.log("[Digitel Conectium] normalizeMsisdn - valor recibido", {
      value,
    });
    if (!value) {
      return null;
    }
    const trimmedValue = value.trim();
    if (!trimmedValue) {
      return null;
    }
    const directDigits = trimmedValue.replace(/\D/g, "");
    if (this.isDigitelPhone(directDigits)) {
      console.log(
        "[Digitel Conectium] normalizeMsisdn - detectado como dígitos directos",
        { directDigits }
      );
      return directDigits;
    }
    const decodedDigits = this.decodePhoneNumber(trimmedValue);
    if (decodedDigits && this.isDigitelPhone(decodedDigits)) {
      console.log(
        "[Digitel Conectium] normalizeMsisdn - detectado tras decodificar",
        { decodedDigits }
      );
      return decodedDigits;
    }
    console.log(
      "[Digitel Conectium] normalizeMsisdn - no se pudo normalizar/no es Digitel",
      { value, trimmedValue, directDigits, decodedDigits }
    );
    return null;
  }

  /**
   * Conectium a veces devuelve el parámetro HE mal formado, por ejemplo:
   *   ?HE=%3FHE%3D?HE=7gcbcdxx?HE=7gcbcdxx
   * que al decodificar queda como:
   *   ?HE=?HE=?HE=7gcbcdxx?HE=7gcbcdxx
   * Es decir, encadena varios "?HE=" (en vez de "&HE=") y a veces queda
   * doble-codificado. Ni Angular Router ni URLSearchParams separan bien
   * ese valor (por eso a veces devuelven null aunque el token esté ahí).
   * Esta función busca de forma robusta el ÚLTIMO token real "HE=<valor>"
   * sin importar si el separador es "?" o "&", ni cuántas veces se repita.
   */
  private extractHeToken(
    raw: string | null | undefined,
    options: { allowWholeValueFallback?: boolean } = {}
  ): string | null {
    const { allowWholeValueFallback = true } = options;
    if (!raw) {
      return null;
    }
    let candidate = raw;
    for (let i = 0; i < 3; i++) {
      try {
        const decoded = decodeURIComponent(candidate);
        if (decoded === candidate) {
          break;
        }
        candidate = decoded;
      } catch {
        break;
      }
    }
    const matches = Array.from(candidate.matchAll(/[?&]he=([^?&=]+)/gi))
      .map((match) => match[1])
      .filter((token) => !!token && token.trim().length > 0);
    if (matches.length > 0) {
      const lastToken = matches[matches.length - 1];
      console.log(
        "[Digitel Conectium] extractHeToken - HE encadenado/mal formado detectado",
        { raw, candidateDecodificado: candidate, tokensEncontrados: matches, tokenUsado: lastToken }
      );
      return lastToken;
    }
    if (!allowWholeValueFallback) {
      return null;
    }
    const trimmed = candidate.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  getHeParam(route?: ActivatedRouteSnapshot): string | null {
    if (route) {
      let current: ActivatedRouteSnapshot | null = route;
      while (current) {
        const rawHeParam =
          current.queryParamMap.get("HE") ?? current.queryParamMap.get("he");
        const heParam = this.extractHeToken(rawHeParam);
        if (heParam) {
          console.log(
            "[Digitel Conectium] HE recibido vía ActivatedRoute (retorno de conectium.site)",
            {
              rawHeParam,
              heParamExtraido: heParam,
              url: typeof window !== "undefined" ? window.location.href : null,
            }
          );
          return heParam;
        }
        current = current.parent;
      }
    }
    if (typeof window === "undefined") {
      return null;
    }
    const params = new URLSearchParams(window.location.search);
    const rawFromSearch = params.get("HE") ?? params.get("he");
    const heFromSearch = this.extractHeToken(rawFromSearch);
    console.log(
      "[Digitel Conectium] getHeParam - lectura directa de window.location.search",
      {
        url: window.location.href,
        search: window.location.search,
        rawFromSearch,
        heFromSearch,
      }
    );
    if (heFromSearch) {
      return heFromSearch;
    }
    // Último recurso: si ni el Router ni URLSearchParams lograron separar
    // el valor (por el encadenado de "?HE=" mal formado), buscamos
    // directamente en la URL completa.
    const heFromHref = this.extractHeToken(window.location.href, {
      allowWholeValueFallback: false,
    });
    console.log(
      "[Digitel Conectium] getHeParam - fallback buscando 'HE=' en toda la URL",
      { url: window.location.href, heFromHref }
    );
    return heFromHref;
  }

  getStoredMsisdn(): string | null {
    if (typeof window === "undefined") {
      return null;
    }
    return this.normalizeMsisdn(localStorage.getItem(DIGITEL_MSISDN_KEY));
  }

  clearStoredMsisdn(): void {
    if (typeof window === "undefined") {
      return;
    }
    localStorage.removeItem(DIGITEL_MSISDN_KEY);
    console.log("[Digitel HE] MSISDN almacenado eliminado");
  }

  storeMsisdn(msisdn: string): void {
    if (typeof window === "undefined") {
      return;
    }
    const normalizedMsisdn = this.normalizeMsisdn(msisdn);
    if (!normalizedMsisdn) {
      return;
    }
    localStorage.setItem(DIGITEL_MSISDN_KEY, normalizedMsisdn);
  }

  private getCaptureAttemptState(): DigitelCaptureAttemptState | null {
    if (typeof window === "undefined") {
      return null;
    }
    const raw = sessionStorage.getItem(DIGITEL_ATTEMPTED_KEY);
    if (!raw) {
      return null;
    }
    try {
      const parsed = JSON.parse(raw) as DigitelCaptureAttemptState;
      if (
        typeof parsed.count === "number" &&
        typeof parsed.at === "number"
      ) {
        return parsed;
      }
    } catch {
      // Compatibilidad con el valor legado "true".
    }
    return { count: 1, at: Date.now() };
  }

  hasAttemptedCapture(): boolean {
    return this.getCaptureAttemptState() !== null;
  }

  canRetryHeCapture(): boolean {
    const state = this.getCaptureAttemptState();
    if (!state) {
      return true;
    }
    if (state.count < DIGITEL_MAX_CAPTURE_ATTEMPTS) {
      return true;
    }
    if (Date.now() - state.at >= DIGITEL_CAPTURE_RETRY_DELAY_MS) {
      this.clearCaptureAttempted();
      return true;
    }
    return false;
  }

  markCaptureAttempted(): void {
    if (typeof window === "undefined") {
      return;
    }
    const previous = this.getCaptureAttemptState();
    const nextState: DigitelCaptureAttemptState = {
      count: (previous?.count ?? 0) + 1,
      at: Date.now(),
    };
    sessionStorage.setItem(DIGITEL_ATTEMPTED_KEY, JSON.stringify(nextState));
    console.log("[Digitel HE] Intento de captura registrado", nextState);
  }

  clearCaptureAttempted(): void {
    if (typeof window === "undefined") {
      return;
    }
    sessionStorage.removeItem(DIGITEL_ATTEMPTED_KEY);
  }

  cleanHeFromUrl(): void {
    if (typeof window === "undefined") {
      return;
    }
    const url = new URL(window.location.href);
    const hadHeParam =
      url.searchParams.has("HE") ||
      url.searchParams.has("he") ||
      /[?&]he=/i.test(window.location.search);
    if (!hadHeParam) {
      return;
    }
    url.searchParams.delete("HE");
    url.searchParams.delete("he");
    const cleanUrl = `${url.origin}${url.pathname}${url.search}${url.hash}`;
    window.history.replaceState({}, "", cleanUrl);
    console.log("[Digitel HE] Parámetro HE inválido removido de la URL", {
      cleanUrl,
    });
  }

  isMobileDevice(): boolean {
    if (typeof window === "undefined") {
      return false;
    }
    return /Android|iPhone|iPod|BlackBerry|Windows Phone|Mobile/i.test(
      navigator.userAgent
    );
  }

  buildHeCaptureReturnUrl(): string {
    if (typeof window === "undefined") {
      return HE_CAPTURE_FALLBACK_ORIGIN;
    }
    const url = new URL(window.location.href);
    url.searchParams.delete("HE");
    url.searchParams.delete("he");
    return url.toString();
  }

  isHeCaptureOrigin(): boolean {
    if (typeof window === "undefined") {
      return false;
    }
    return HE_CAPTURE_ORIGINS.includes(window.location.origin);
  }

  resolveHeMsisdn(route?: ActivatedRouteSnapshot): string | null {
    const heParam = this.getHeParam(route);
    if (heParam) {
      const fromHe = this.normalizeMsisdn(heParam);
      console.log("[Digitel Conectium] resolveHeMsisdn - resultado de conectium.site", {
        heParamCrudo: heParam,
        numeroNormalizado: fromHe,
      });
      if (fromHe) {
        this.storeMsisdn(fromHe);
        this.clearCaptureAttempted();
        return fromHe;
      }
      this.cleanHeFromUrl();
    }
    const stored = this.getStoredMsisdn();
    console.log(
      "[Digitel Conectium] resolveHeMsisdn - sin HE válido, usando lo almacenado en localStorage",
      { storedMsisdn: stored, heParamCrudo: heParam }
    );
    return stored;
  }

  shouldRedirectToHeCapture(route?: ActivatedRouteSnapshot): boolean {
    const captureAttemptState = this.getCaptureAttemptState();
    console.log("[Digitel Conectium] shouldRedirectToHeCapture - estado actual", {
      isMobileDevice: this.isMobileDevice(),
      isLikelyOnWifi: this.isLikelyOnWifi(),
      heParam: this.getHeParam(route),
      storedMsisdn: this.getStoredMsisdn(),
      captureAttemptState,
      canRetryHeCapture: this.canRetryHeCapture(),
    });
    if (typeof window === "undefined" || !this.isMobileDevice()) {
      return false;
    }
    if (this.isLikelyOnWifi()) {
      console.warn(
        "[Digitel HE] WiFi detectado: no se redirige a Conectium. " +
          "Activa datos móviles Digitel y recarga."
      );
      return false;
    }
    if (this.resolveHeMsisdn(route)) {
      return false;
    }
    if (!this.canRetryHeCapture()) {
      console.warn(
        "[Digitel HE] Se alcanzó el máximo de reintentos en esta sesión. " +
          `Espera ${DIGITEL_CAPTURE_RETRY_DELAY_MS / 1000}s o limpia sessionStorage.${DIGITEL_ATTEMPTED_KEY}.`
      );
      return false;
    }
    return true;
  }

  resolveMsisdn(route?: ActivatedRouteSnapshot): string | null {
    const fromHe = this.resolveHeMsisdn(route);
    if (fromHe) {
      return fromHe;
    }
    const phone = localStorage.getItem("phone");
    if (phone) {
      return this.normalizeMsisdn(phone);
    }
    return null;
  }

  attemptHeAutoLogin(
    authService: AuthService,
    route?: ActivatedRouteSnapshot
  ): boolean {
    const msisdn = this.resolveHeMsisdn(route);
    if (!msisdn) {
      return false;
    }
    if (!this.heAutoLoginTriggered) {
      this.heAutoLoginTriggered = true;
      authService.userLogin(msisdn, true, {
        onError: () => {
          console.warn(
            "[Digitel HE] Auto-login falló; se limpia MSISDN guardado para permitir nueva captura HE",
            { msisdn }
          );
          this.clearStoredMsisdn();
          this.heAutoLoginTriggered = false;
          this.clearCaptureAttempted();
        },
      });
    }
    return true;
  }

  isDigitelPhone(phone: string | null | undefined): boolean {
    if (!phone) {
      return false;
    }
    const digits = phone.replace(/\D/g, "");
    return DIGITEL_PREFIXES.some((prefix) => digits.startsWith(prefix));
  }

  parseVenezuelaPhone(phoneRaw: string): ParsedDigitelPhone | null {
    const onlyDigits = phoneRaw.replace(/\D/g, "");
    if (!onlyDigits) {
      return null;
    }
    let nationalNumber = onlyDigits;
    if (onlyDigits.startsWith("58") && onlyDigits.length >= 12) {
      nationalNumber = onlyDigits.slice(2);
    } else if (onlyDigits.startsWith("0") && onlyDigits.length >= 11) {
      nationalNumber = onlyDigits.slice(1);
    }
    if (nationalNumber.length < 10) {
      return null;
    }
    const phoneCode = nationalNumber.slice(0, 3);
    const phoneNumber = nationalNumber.slice(3, 10);
    if (!["412", "422"].includes(phoneCode)) {
      return null;
    }
    return {
      phoneCode,
      phoneNumber,
      fullPhone: `58${phoneCode}${phoneNumber}`,
    };
  }

  shouldRedirectToDigitelSubscription(isMobile: boolean): boolean {
    if (!isMobile || typeof window === "undefined") {
      return false;
    }
    const msisdn = this.resolveMsisdn();
    return !!msisdn && this.isDigitelPhone(msisdn);
  }

  getDigitelSubscriptionRoute(): string {
    return "/premium/operator/digitel";
  }

  /**
   * Hace un fetch de diagnóstico a la URL de Conectium ANTES de navegar,
   * para poder loguear el status/headers/body real de su respuesta.
   * Una vez que se hace `window.location.href` la app se destruye y ya no
   * hay forma de leer qué devolvió la página (es una navegación completa,
   * no un XHR), por eso este paso previo es la única forma de "verla" en consola.
   */
  private async logConectiumResponse(captureUrl: string): Promise<void> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    try {
      const response = await fetch(captureUrl, {
        method: "GET",
        signal: controller.signal,
        redirect: "manual",
      });
      const headersObj: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        headersObj[key] = value;
      });
      let bodyPreview: string | null = null;
      try {
        bodyPreview = (await response.clone().text()).slice(0, 1000);
      } catch {
        bodyPreview = "[no se pudo leer el body]";
      }
      console.log("[Digitel Conectium] Respuesta HTTP de conectium.site", {
        captureUrl,
        status: response.status,
        statusText: response.statusText,
        type: response.type,
        redirected: response.redirected,
        headers: headersObj,
        bodyPreview,
      });
    } catch (error) {
      console.log(
        "[Digitel Conectium] No se pudo leer la respuesta (probable bloqueo CORS, timeout o error de red real)",
        {
          captureUrl,
          error: error instanceof Error ? error.message : error,
        }
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async redirectToOperatorCapture(returnUrl?: string): Promise<void> {
    if (typeof window === "undefined") {
      return;
    }
    if (this.isLikelyOnWifi()) {
      console.warn(
        "[Digitel HE] WiFi detectado: omitiendo redirección a Conectium. " +
          "Activa datos móviles Digitel y recarga."
      );
      return;
    }
    const urlRetorno = returnUrl ?? this.buildHeCaptureReturnUrl();
    this.markCaptureAttempted();
    const captureUrl = `${DIGITEL_OPERATOR_URL}?content=${encodeURIComponent(urlRetorno)}`;
    console.info("[Digitel HE] Redirigiendo a Conectium", {
      returnUrl: urlRetorno,
      captureUrl,
      isRegisteredOrigin: this.isHeCaptureOrigin(),
      preRedirectDelayMs: DIGITEL_PRE_REDIRECT_DELAY_MS,
    });
    // Se corren en paralelo: el diagnóstico no debe sumar más espera de la
    // necesaria, ya que ambos cumplen el mismo propósito de darle tiempo
    // a la red del operador antes de la navegación real.
    await Promise.all([
      this.logConectiumResponse(captureUrl),
      new Promise<void>((resolve) =>
        setTimeout(resolve, DIGITEL_PRE_REDIRECT_DELAY_MS)
      ),
    ]);
    window.location.href = captureUrl;
  }
}
