import { Injectable, effect, inject, untracked } from "@angular/core";
import { Meta, Title } from "@angular/platform-browser";
import { normalizeLanguageCode } from "../utils/language";
import { WeglotLanguageService } from "./weglot-language.service";

/** Texto fijo de la interfaz en cada idioma que ofrece el producto. */
export interface LocalizedText {
  es: string;
  en: string;
}

export type PageLanguage = keyof LocalizedText;

/** Texto del idioma pedido; el español es el original y el respaldo. */
export function pickLocalizedText(
  text: LocalizedText,
  language: string | null | undefined
): string {
  const base = normalizeLanguageCode(language)?.split("-")[0];
  return base === "en" && text.en ? text.en : text.es;
}

interface PageSeo {
  title: LocalizedText | string;
  description?: LocalizedText;
}

/**
 * Título de la pestaña (y meta description) en el idioma de la página.
 * Weglot solo traduce `<title>` al escanear la página entera (arranque o
 * cambio de idioma), así que un `setTitle` en la navegación SPA quedaría en
 * español. Un texto que ya viene en el idioma servido (nombres de la API) se
 * pasa como string y se usa tal cual.
 */
@Injectable({
  providedIn: "root",
})
export class PageTitleService {
  private readonly titleService = inject(Title);
  private readonly metaService = inject(Meta);
  private readonly weglotLanguageService = inject(WeglotLanguageService);
  private current: PageSeo | null = null;

  constructor() {
    // El idioma efectivo puede resolverse después de que la página fije su
    // título (multilenguaje encendido o idioma sugerido al arrancar).
    effect(() => {
      const language = this.language();
      untracked(() => this.apply(language));
    });
  }

  /** Idioma de la página; con el multilenguaje apagado, el original. */
  language(): PageLanguage {
    if (!this.weglotLanguageService.isEnabled()) return "es";
    const language = this.weglotLanguageService.contentLanguage();
    return pickLocalizedText({ es: "es", en: "en" }, language) as PageLanguage;
  }

  setTitle(title: LocalizedText | string, description?: LocalizedText): void {
    this.current = { title, description };
    this.apply(this.language());
  }

  private apply(language: PageLanguage): void {
    if (!this.current) return;
    const { title, description } = this.current;
    this.titleService.setTitle(
      typeof title === "string" ? title : pickLocalizedText(title, language)
    );
    if (description) {
      this.metaService.updateTag({
        name: "description",
        content: pickLocalizedText(description, language),
      });
    }
  }
}
