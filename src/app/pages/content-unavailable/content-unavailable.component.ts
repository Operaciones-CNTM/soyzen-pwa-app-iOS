import { Component, computed, inject, input } from "@angular/core";
import { Router } from "@angular/router";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";
import { ContentUnavailableReason } from "@shared/utils/content-unavailable";

/**
 * Texto del CTA por idioma. Weglot traducía "Ir al inicio" como "Go to the
 * top" (ir arriba), así que el botón no pasa por Weglot.
 */
const CTA_LABELS: Readonly<Record<string, string>> = {
  es: "Ir al inicio",
  en: "Go to Home",
};

/** Título de la variante "sin versión en tu idioma"; tampoco pasa por Weglot. */
const LANGUAGE_TITLES: Readonly<Record<string, string>> = {
  es: "Este contenido no está disponible en tu idioma.",
  en: "This content is not available in your language.",
};

/**
 * "Contenido no disponible": un contenido publicado existe pero está bloqueado
 * en el país del usuario (`region`) o es un video/audio sin versión en el
 * idioma de la página (`language`, desde el `data` de la ruta). Se muestra sin
 * cambiar la URL del contenido (ver `showContentUnavailable`); Weglot traduce
 * el título de la región y el texto.
 */
@Component({
  selector: "app-content-unavailable",
  standalone: true,
  templateUrl: "./content-unavailable.component.html",
  styleUrl: "./content-unavailable.component.scss",
})
export default class ContentUnavailableComponent {
  private readonly router = inject(Router);
  private readonly languageService = inject(WeglotLanguageService);

  readonly reason = input<ContentUnavailableReason>("region");

  private readonly language = computed(
    () => this.languageService.contentLanguage().split("-")[0],
  );

  readonly ctaLabel = computed(() => CTA_LABELS[this.language()] ?? CTA_LABELS["es"]);

  readonly languageTitle = computed(
    () => LANGUAGE_TITLES[this.language()] ?? LANGUAGE_TITLES["es"],
  );

  goHome(): void {
    void this.router.navigate(["/home"]);
  }
}
