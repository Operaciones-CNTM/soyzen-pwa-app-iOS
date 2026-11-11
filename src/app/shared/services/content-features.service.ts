import { Injectable, signal } from '@angular/core';

/**
 * Interruptores públicos de contenido que decide la API (`GET /content-features`).
 * No depende de HttpClient a propósito: lo leen interceptores y no debe crear ciclos.
 * Mientras no se sepa, o si la consulta falla, el multilenguaje queda apagado.
 */
@Injectable({
  providedIn: 'root'
})
export class ContentFeaturesService {
  private readonly _localizationEnabled = signal<boolean>(false);
  readonly localizationEnabled = this._localizationEnabled.asReadonly();

  setLocalizationEnabled(enabled: unknown): void {
    this._localizationEnabled.set(enabled === true);
  }
}
