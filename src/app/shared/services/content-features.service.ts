import { Injectable, signal } from '@angular/core';
import { toSupportedLanguageCode } from '../utils/language';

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

  private readonly _suggestedLanguage = signal<string | null>(null);
  /**
   * Idioma en que la API sirve el contenido a esta visita sin `x-context-language`
   * (navegador → país). Solo idiomas que ofrece el producto; si no, `null`.
   */
  readonly suggestedLanguage = this._suggestedLanguage.asReadonly();

  setLocalizationEnabled(enabled: unknown): void {
    this._localizationEnabled.set(enabled === true);
  }

  setSuggestedLanguage(language: unknown): void {
    this._suggestedLanguage.set(toSupportedLanguageCode(language));
  }
}
