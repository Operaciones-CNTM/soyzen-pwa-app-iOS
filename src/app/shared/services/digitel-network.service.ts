import { Injectable } from "@angular/core";
import { ActivatedRouteSnapshot } from "@angular/router";

export const DIGITEL_MSISDN_KEY = "digitel_msisdn";
export const DIGITEL_ATTEMPTED_KEY = "digitel_attempted";
export const DIGITEL_OPERATOR_URL = "http://www.conectium.site/headersAWG.jsp";
const DIGITEL_PREFIXES = ["58412", "58422"];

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
  decodePhoneNumber(encoded: string): string | null {
    try {
      return parseInt(encoded, 36).toString();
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
    return directDigits || decodedDigits;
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
    const normalizedMsisdn = this.normalizeMsisdn(msisdn) ?? msisdn;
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

  resolveMsisdn(route?: ActivatedRouteSnapshot): string | null {
    const fromQuery = this.normalizeMsisdn(route?.queryParamMap.get("HE"));
    if (fromQuery) {
      this.storeMsisdn(fromQuery);
      return fromQuery;
    }
    const stored = this.getStoredMsisdn();
    if (stored) {
      return stored;
    }
    const phone = localStorage.getItem("phone");
    if (phone && this.isDigitelPhone(phone)) {
      return phone;
    }
    return null;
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
    const urlRetorno = returnUrl ?? window.location.href;
    this.markCaptureAttempted();
    window.location.href = `${DIGITEL_OPERATOR_URL}?content=${encodeURIComponent(urlRetorno)}`;
  }
}
