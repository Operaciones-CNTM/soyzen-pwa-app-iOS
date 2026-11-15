import { Component, computed, inject } from "@angular/core";
import { Router } from "@angular/router";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";

/**
 * Texto del CTA por idioma. Weglot traducía "Ir al inicio" como "Go to the
 * top" (ir arriba), así que el botón no pasa por Weglot.
 */
const CTA_LABELS: Readonly<Record<string, string>> = {
  es: "Ir al inicio",
  en: "Go to Home",
};

/**
 * "Contenido no disponible": un contenido publicado existe pero está bloqueado
 * en el país del usuario. Se muestra sin cambiar la URL del contenido (ver
 * `showContentUnavailable`); Weglot traduce el título y el texto.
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

  readonly ctaLabel = computed(() => {
    const language = this.languageService.contentLanguage().split("-")[0];
    return CTA_LABELS[language] ?? CTA_LABELS["es"];
  });

  goHome(): void {
    void this.router.navigate(["/home"]);
  }
}
