import { Directive, ElementRef, effect, inject, input } from '@angular/core';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { sameBaseLanguage } from '@shared/utils/language';

/**
 * Directiva para evitar la traducción automática de Weglot en contenido
 * servido por la API en el mismo idioma activo de la página.
 */
@Directive({
  selector: '[appSkipAutoTranslate]',
  standalone: true,
})
export class SkipAutoTranslateDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly weglotLanguage = inject(WeglotLanguageService);

  readonly resolvedLanguage = input<string | null | undefined>(undefined, {
    alias: 'appSkipAutoTranslate',
  });

  private readonly hadInitialNotranslateClass: boolean;
  private readonly initialTranslateAttr: string | null;
  private readonly initialWgAttr: string | null;

  constructor() {
    const el = this.host.nativeElement;
    this.hadInitialNotranslateClass = el.classList.contains('notranslate');
    this.initialTranslateAttr = el.getAttribute('translate');
    this.initialWgAttr = el.getAttribute('data-wg-notranslate');

    effect(() => {
      const resolved = this.resolvedLanguage();
      const current = this.weglotLanguage.contentLanguage
        ? this.weglotLanguage.contentLanguage()
        : this.weglotLanguage.currentLanguage();
      const shouldSkip = sameBaseLanguage(resolved, current);

      if (shouldSkip) {
        el.setAttribute('data-wg-notranslate', '');
        el.setAttribute('translate', 'no');
        el.classList.add('notranslate');
      } else {
        if (this.initialWgAttr === null) {
          el.removeAttribute('data-wg-notranslate');
        } else {
          el.setAttribute('data-wg-notranslate', this.initialWgAttr);
        }
        if (this.initialTranslateAttr === null) {
          el.removeAttribute('translate');
        } else {
          el.setAttribute('translate', this.initialTranslateAttr);
        }
        if (!this.hadInitialNotranslateClass) {
          el.classList.remove('notranslate');
        }
      }
    });
  }
}
