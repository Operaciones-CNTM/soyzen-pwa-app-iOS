import { Injectable, signal } from '@angular/core';

const BP_CODE_MAX_LENGTH = 8;

/**
 * Digitel HE a veces deja el bp como `SOY22ZEN?HE=?HE=...`.
 * Nos quedamos solo con el prefijo alfanumérico válido (máx. 8).
 */
export function normalizeBpCode(code?: string | null): string | null {
  if (!code) {
    return null;
  }
  const alphanumericPrefix =
    code.trim().toUpperCase().match(/^[A-Z0-9]+/)?.[0] ?? '';
  if (
    !alphanumericPrefix ||
    alphanumericPrefix.length > BP_CODE_MAX_LENGTH
  ) {
    return null;
  }
  return alphanumericPrefix;
}

@Injectable({
  providedIn: 'root',
})
export class UrlParamManagerService {
  private readonly bpParam = signal<string | null>(null);
  private readonly paywallShown = signal(false);
  private readonly skipBpLandingParam = signal(false);

  get bp(): string | null {
    return this.bpParam();
  }

  set bp(value: string | null) {
    this.bpParam.set(normalizeBpCode(value));
  }

  get skipBpLanding(): boolean {
    return this.skipBpLandingParam();
  }

  set skipBpLanding(value: boolean) {
    this.skipBpLandingParam.set(value);
  }

  wasPaywallShown(): boolean {
    return this.paywallShown();
  }

  markPaywallShown(): void {
    this.paywallShown.set(true);
  }
}
