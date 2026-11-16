import { Component, effect, inject, input, signal, untracked } from "@angular/core";
import { TypeConfigGlobal } from "@shared/interfaces/config-global.interface";
import { TermConditionsService } from "@shared/services/terms-conditions.service";
import {
  LocalizedText,
  PageTitleService,
} from "@shared/services/page-title.service";

/** Título de la pestaña por documento legal. */
const PAGE_TITLES: Partial<Record<TypeConfigGlobal, LocalizedText>> = {
  [TypeConfigGlobal.TermsAndConditions]: {
    es: "Términos y Condiciones | SoyZen",
    en: "Terms and Conditions | SoyZen",
  },
  [TypeConfigGlobal.CookiePolicy]: {
    es: "Políticas de Cookies | SoyZen",
    en: "Cookie Policy | SoyZen",
  },
  [TypeConfigGlobal.TermsAndConditionsTryAndBuy]: {
    es: "T&C período de prueba gratuito | SoyZen",
    en: "Free Trial T&C | SoyZen",
  },
  [TypeConfigGlobal.PrivacyPolicy]: {
    es: "Políticas de Privacidad | SoyZen",
    en: "Privacy Policy | SoyZen",
  },
};

@Component({
  selector: "app-term-conditions",
  standalone: true,
  imports: [],
  templateUrl: "./term-conditions.component.html",
  styleUrl: "./term-conditions.component.scss",
})
export class TermConditionsComponent {
  title = input<string>("Términos y Condiciones");
  type = input<TypeConfigGlobal>(TypeConfigGlobal.TermsAndConditions);

  termConditionsService = inject(TermConditionsService);
  private readonly pageTitleService = inject(PageTitleService);

  content = signal<string>("");
  loading = signal<boolean>(true);
  error = signal<boolean>(false);

  constructor() {
    /*
     * Sin untracked + allowSignalWrites, loadContent() escribe loading/error
     * dentro del effect → NG0600 y el spinner se queda en "Cargando…" para siempre
     * (Términos, Cookies, Privacidad, Try&Buy del footer).
     */
    effect(
      () => {
        const type = this.type();
        untracked(() => {
          const pageTitle = PAGE_TITLES[type];
          if (pageTitle) {
            this.pageTitleService.setTitle(pageTitle);
          }
          void this.loadContent(type);
        });
      },
      { allowSignalWrites: true },
    );
  }

  private async loadContent(type: TypeConfigGlobal): Promise<void> {
    this.loading.set(true);
    this.error.set(false);
    try {
      const content = await this.termConditionsService.getContent(type);
      this.content.set(content);
      this.error.set(false);
    } catch {
      this.content.set("");
      this.error.set(true);
    } finally {
      this.loading.set(false);
    }
  }
}
