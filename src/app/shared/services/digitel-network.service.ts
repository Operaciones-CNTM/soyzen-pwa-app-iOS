import { Injectable } from "@angular/core";
import { ActivatedRouteSnapshot } from "@angular/router";
import { AuthService } from "@services/auth.service";

export const DIGITEL_MSISDN_KEY = "digitel_msisdn";
export const DIGITEL_ATTEMPTED_KEY = "digitel_attempted";
export const DIGITEL_OPERATOR_URL = "http://www.conectium.site/headersAWG.jsp";
const DIGITEL_PREFIXES = ["58412", "58422"];
const HE_CAPTURE_ORIGINS = [
  "https://front-dev.soyzen.com",
  "https://front-qa.soyzen.com",
  "https://front-prod.soyzen.com",
  "https://soyzen.com",
  "https://www.soyzen.com",
];
const HE_CAPTURE_FALLBACK_ORIGIN = "https://front-dev.soyzen.com";

export type DigitelNetworkState = "connecting" | "detected" | "undetected";

export interface ParsedDigitelPhone {
  phoneCode: string;
  phoneNumber: string;
  fullPhone: string;
}

@Injectable({
  providedIn: "root",
})
export class DigitelNetworkService {
  private heAutoLoginTriggered = false;

  decodePhoneNumber(encoded: string): string | null {
    try {
      const decoded = parseInt(encoded, 36);
      if (Number.isNaN(decoded)) {
        return null;
      }
      return decoded.toString();
    } catch (error) {
      console.error("Error al decodificar el número de Digitel", error);
      return null;
    }
  }

  normalizeMsisdn(value: string | null | undefined): string | null {
    if (!value) {
      return null;
    }
    const trimmedValue = value.trim();
    if (!trimmedValue) {
      return null;
    }
    const directDigits = trimmedValue.replace(/\D/g, "");
    if (this.isDigitelPhone(directDigits)) {
      return directDigits;
    }
    const decodedDigits = this.decodePhoneNumber(trimmedValue);
    if (decodedDigits && this.isDigitelPhone(decodedDigits)) {
      return decodedDigits;
    }
    return null;
  }

  getHeParam(route?: ActivatedRouteSnapshot): string | null {
    if (route) {
      let current: ActivatedRouteSnapshot | null = route;
      while (current) {
        const heParam =
          current.queryParamMap.get("HE") ?? current.queryParamMap.get("he");
        if (heParam) {
          return heParam;
        }
        current = current.parent;
      }
    }
    if (typeof window === "undefined") {
      return null;
    }
    const params = new URLSearchParams(window.location.search);
    return params.get("HE") ?? params.get("he");
  }

  getStoredMsisdn(): string | null {
    if (typeof window === "undefined") {
      return null;
    }
    return this.normalizeMsisdn(localStorage.getItem(DIGITEL_MSISDN_KEY));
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

  hasAttemptedCapture(): boolean {
    if (typeof window === "undefined") {
      return false;
    }
    return !!sessionStorage.getItem(DIGITEL_ATTEMPTED_KEY);
  }

  markCaptureAttempted(): void {
    if (typeof window === "undefined") {
      return;
    }
    sessionStorage.setItem(DIGITEL_ATTEMPTED_KEY, "true");
  }

  clearCaptureAttempted(): void {
    if (typeof window === "undefined") {
      return;
    }
    sessionStorage.removeItem(DIGITEL_ATTEMPTED_KEY);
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
      if (fromHe) {
        this.storeMsisdn(fromHe);
        this.clearCaptureAttempted();
        return fromHe;
      }
    }
    return this.getStoredMsisdn();
  }

  shouldRedirectToHeCapture(route?: ActivatedRouteSnapshot): boolean {
    if (typeof window === "undefined" || !this.isMobileDevice()) {
      return false;
    }
    if (this.getHeParam(route)) {
      return false;
    }
    if (this.getStoredMsisdn()) {
      return false;
    }
    if (this.hasAttemptedCapture()) {
      console.warn(
        "[Digitel HE] Ya se intentó capturar en esta sesión sin éxito. " +
          "Limpia sessionStorage.digitel_attempted y recarga."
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
      authService.userLogin(msisdn, true);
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

  redirectToOperatorCapture(returnUrl?: string): void {
    if (typeof window === "undefined") {
      return;
    }
    const urlRetorno = returnUrl ?? this.buildHeCaptureReturnUrl();
    this.markCaptureAttempted();
    const captureUrl = `${DIGITEL_OPERATOR_URL}?content=${encodeURIComponent(urlRetorno)}`;
    console.info("[Digitel HE] Redirigiendo a Conectium", {
      returnUrl: urlRetorno,
      captureUrl,
      isRegisteredOrigin: this.isHeCaptureOrigin(),
    });
    window.location.href = captureUrl;
  }
}
