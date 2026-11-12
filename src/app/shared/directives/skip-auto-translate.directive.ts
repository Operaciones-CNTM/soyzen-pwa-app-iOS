import { Directive, ElementRef, computed, inject, input } from '@angular/core';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { sameBaseLanguage } from '@shared/utils/language';

/**
 * Directiva para evitar la traducción automática de Weglot en contenido
 * servido por la API en el mismo idioma activo de la página.
 * Aplica los atributos en el mismo pase de renderizado (host bindings)
 * para que Weglot MutationObserver nunca vea el nodo sin marcar.
 */
@Directive({
  selector: '[appSkipAutoTranslate]',
  standalone: true,
  host: {
    '[attr.data-wg-notranslate]': 'dataWgNotranslate()',
    '[attr.translate]': 'translateAttr()',
    '[class.notranslate]': 'notranslateClass()',
  },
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

  readonly shouldSkip = computed(() => {
    const resolved = this.resolvedLanguage();
    const current = this.weglotLanguage.contentLanguage
      ? this.weglotLanguage.contentLanguage()
      : this.weglotLanguage.currentLanguage();
    return sameBaseLanguage(resolved, current);
  });

  readonly dataWgNotranslate = computed<string | null>(() => {
    return this.shouldSkip() ? '' : this.initialWgAttr;
  });

  readonly translateAttr = computed<string | null>(() => {
    return this.shouldSkip() ? 'no' : this.initialTranslateAttr;
  });

  readonly notranslateClass = computed<boolean>(() => {
    return this.shouldSkip() || this.hadInitialNotranslateClass;
  });

  constructor() {
    const el = this.host.nativeElement;
    this.hadInitialNotranslateClass = el.classList.contains('notranslate');
    this.initialTranslateAttr = el.getAttribute('translate');
    this.initialWgAttr = el.getAttribute('data-wg-notranslate');
  }
}
