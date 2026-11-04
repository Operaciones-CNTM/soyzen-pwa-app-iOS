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
  private readonly hadInitialTranslateAttr: boolean;
  private readonly hadInitialWgAttr: boolean;

  constructor() {
    const el = this.host.nativeElement;
    this.hadInitialNotranslateClass = el.classList.contains('notranslate');
    this.hadInitialTranslateAttr = el.hasAttribute('translate');
    this.hadInitialWgAttr = el.hasAttribute('data-wg-notranslate');

    effect(() => {
      const resolved = this.resolvedLanguage();
      const current = this.weglotLanguage.currentLanguage();
      const shouldSkip = sameBaseLanguage(resolved, current);

      if (shouldSkip) {
        el.setAttribute('data-wg-notranslate', '');
        el.setAttribute('translate', 'no');
        el.classList.add('notranslate');
      } else {
        if (!this.hadInitialWgAttr) {
          el.removeAttribute('data-wg-notranslate');
        }
        if (!this.hadInitialTranslateAttr) {
          el.removeAttribute('translate');
        }
        if (!this.hadInitialNotranslateClass) {
          el.classList.remove('notranslate');
        }
      }
    });
  }
}
