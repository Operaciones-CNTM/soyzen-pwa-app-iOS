import { Component, HostListener, inject, input, signal } from "@angular/core";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";
import { UserLanguageSyncService } from "@shared/services/user-language-sync.service";

/**
 * Selector de idioma reutilizable (encabezado, paywall, reproductores, pie).
 * Aplica la misma elección explícita que decide el idioma del contenido de
 * la API; cambiar de idioma recarga la página (ver WeglotLanguageService).
 */
@Component({
  selector: "app-language-switcher",
  standalone: true,
  host: {
    '[class.header]': "variant() === 'header'",
    '[class.paywall]': "variant() === 'paywall'",
    '[class.player]': "variant() === 'player'",
    '[class.footer]': "variant() === 'footer'",
    '[class.mobile]': 'mobile()',
    // Inline: el `display: flex` de :host le ganaría a [hidden].
    '[style.display]': "isEnabled() ? null : 'none'",
  },
  template: `
    <div class="language-switcher-wrapper" [class.mobile]="mobile()">
      <button
        type="button"
        class="language-switcher"
        [class.mobile]="mobile()"
        [class.open]="menuOpen() && variant() === 'player'"
        aria-label="Cambiar idioma"
        aria-haspopup="true"
        [attr.aria-expanded]="menuOpen()"
        title="Cambiar idioma"
        (click)="toggleMenu($event)"
      >
        <span
          class="material-symbols-rounded notranslate"
          translate="no"
          data-wg-notranslate
          aria-hidden="true"
        >
          language
        </span>
        @if (variant() === 'footer') {
          <!-- Pie: escritorio con el nombre del idioma; móvil con el código. -->
          <span class="language-switcher-label notranslate" translate="no" data-wg-notranslate>
            {{ mobile() ? getLanguageCode(currentLanguage()) : getLanguageLabel(currentLanguage()) }}
          </span>
        }
      </button>

      <div class="language-dropdown" [class.closed]="!menuOpen()" [attr.inert]="menuOpen() ? null : ''">
        @for (language of availableLanguages(); track language) {
          <button
            type="button"
            class="language-option"
            [class.active]="language === currentLanguage()"
            [attr.aria-pressed]="language === currentLanguage()"
            [attr.lang]="language"
            (click)="selectLanguage(language, $event)"
          >
            {{ getLanguageLabel(language) }}
          </button>
        }
      </div>
    </div>
  `,
  styleUrl: './language-switcher.component.scss',
  styles: [
    `
      :host {
        display: flex;
      }
      .language-switcher-wrapper {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 42px;
        height: 42px;
      }
      .language-switcher {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        padding: 0;
        border: 0;
        border-radius: 60px;
        background: rgba(255, 255, 255, 0.14);
        color: #ffffff;
        cursor: pointer;
        transition: background-color 0.2s ease;
      }
      .language-switcher:hover,
      .language-switcher.open {
        background: rgba(255, 255, 255, 0.24);
      }
      .language-switcher .material-symbols-rounded {
        font-size: 22px;
        line-height: 1;
      }
      .language-dropdown {
        position: absolute;
        top: calc(100% + 8px);
        right: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 96px;
        padding: 4px;
        border-radius: 12px;
        background: rgba(28, 25, 23, 0.92);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
        z-index: 1003;
        /* Siempre montado; se oculta con clases (backdrop-filter + desmontar
           a mitad de la animación deja un "fantasma" casi invisible). */
        transition: opacity 0.12s ease;

        &.closed {
          opacity: 0;
          pointer-events: none;
        }
      }
      .language-option {
        padding: 8px 12px;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: #ffffff;
        font-size: 14px;
        text-align: left;
        cursor: pointer;
      }
      .language-option:hover {
        background: rgba(255, 255, 255, 0.12);
      }
      .language-option.active {
        background: rgba(255, 255, 255, 0.18);
        font-weight: 600;
      }
    `,
  ],
})
export class LanguageSwitcherComponent {
  readonly variant = input<'header' | 'paywall' | 'player' | 'footer'>('player');
  readonly mobile = input<boolean>(false);
  private readonly weglotLanguageService = inject(WeglotLanguageService);
  private readonly userLanguageSync = inject(UserLanguageSyncService);

  readonly menuOpen = signal<boolean>(false);
  readonly isEnabled = this.weglotLanguageService.isEnabled;
  readonly currentLanguage = this.weglotLanguageService.currentLanguage;
  readonly availableLanguages = this.weglotLanguageService.availableLanguages;

  toggleMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.menuOpen.update((isOpen) => !isOpen);
  }

  selectLanguage(language: string, event: MouseEvent): void {
    event.stopPropagation();
    this.menuOpen.set(false);
    void this.userLanguageSync.selectLanguage(language);
  }

  getLanguageLabel(language: string): string {
    return this.weglotLanguageService.getLanguageLabel(language);
  }

  getLanguageCode(language: string): string {
    return (language || '').split('-')[0].toUpperCase();
  }

  @HostListener("document:keydown.escape")
  onEscape(): void {
    this.menuOpen.set(false);
  }

  @HostListener("document:click")
  onDocumentClick(): void {
    this.menuOpen.set(false);
  }
}
