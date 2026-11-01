import { Injectable, signal } from '@angular/core';

/**
 * País resuelto de verdad (no el fallback) para el header `x-context-country`.
 * No depende de HttpClient a propósito: lo lee un interceptor y no debe crear ciclos.
 */
@Injectable({
  providedIn: 'root'
})
export class ContentCountryService {
  private readonly _resolvedCountry = signal<string | null>(null);
  readonly resolvedCountry = this._resolvedCountry.asReadonly();

  setResolvedCountry(code: unknown): void {
    if (typeof code !== 'string') return;
    const normalized = code.trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(normalized)) {
      this._resolvedCountry.set(normalized);
    }
  }
}
