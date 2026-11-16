import { TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ContentFeaturesService } from './content-features.service';
import { WeglotLanguageService } from './weglot-language.service';

const SELECTED_KEY = 'weglot_selected_language';
const EXPLICIT_KEY = 'soyzen_explicit_language';
const WGLANG_KEY = 'wglang';

describe('WeglotLanguageService explicit language', () => {
  let service: WeglotLanguageService;
  let originalWeglot: Window['Weglot'];

  beforeEach(() => {
    originalWeglot = window.Weglot;
    localStorage.removeItem(SELECTED_KEY);
    localStorage.removeItem(EXPLICIT_KEY);
    localStorage.removeItem(WGLANG_KEY);

    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    TestBed.inject(ContentFeaturesService).setLocalizationEnabled(true);
    service = TestBed.inject(WeglotLanguageService);
    reloadSpy = spyOn(service as unknown as { reloadPage: () => void }, 'reloadPage');
  });

  let reloadSpy: jasmine.Spy;

  afterEach(() => {
    document.documentElement.classList.remove('wg-translating');
    document.documentElement.lang = 'es';
    window.Weglot = originalWeglot;
    localStorage.removeItem(SELECTED_KEY);
    localStorage.removeItem(EXPLICIT_KEY);
    localStorage.removeItem(WGLANG_KEY);
  });

  const mockWeglot = () => {
    let current = 'es';
    window.Weglot = {
      initialize: () => undefined,
      switchTo: (language: string) => {
        current = language;
      },
      getCurrentLang: () => current,
    };
  };

  it('returns null when the language was only detected, not chosen', () => {
    localStorage.setItem(SELECTED_KEY, 'en');

    expect(service.getExplicitLanguage()).toBeNull();
  });

  it('records the language chosen in a selector', fakeAsync(() => {
    mockWeglot();

    void service.switchLanguage('en');

    expect(service.getExplicitLanguage()).toBe('en');
    flush();
  }));

  it('does not record internal restores as an explicit choice', fakeAsync(() => {
    mockWeglot();

    void service.switchLanguage('en', false);

    expect(service.getExplicitLanguage()).toBeNull();
    flush();
    expect(reloadSpy).not.toHaveBeenCalled();
  }));

  it('reloads once the explicit language changes, so the API serves the new one', fakeAsync(() => {
    mockWeglot();

    void service.switchLanguage('en');
    flush();

    expect(reloadSpy).toHaveBeenCalledTimes(1);
  }));

  it('hides the page before reloading, so the original language never flashes', fakeAsync(() => {
    mockWeglot();

    void service.switchLanguage('en');

    expect(document.documentElement.classList).toContain('wg-translating');
    flush();
  }));

  it('still reloads when Weglot fails to switch, so the page does not stay hidden', fakeAsync(() => {
    mockWeglot();
    spyOn(
      service as unknown as { applyWeglotLanguage: () => Promise<void> },
      'applyWeglotLanguage',
    ).and.rejectWith(new Error('weglot down'));

    service.switchLanguage('en').catch(() => undefined);
    flush();

    expect(reloadSpy).toHaveBeenCalledTimes(1);
  }));

  it('still reloads when the Weglot switch never finishes', fakeAsync(() => {
    mockWeglot();
    spyOn(
      service as unknown as { applyWeglotLanguage: () => Promise<void> },
      'applyWeglotLanguage',
    ).and.returnValue(new Promise<void>(() => undefined));

    void service.switchLanguage('en');
    tick(service.WEGLOT_SWITCH_BEFORE_RELOAD_MS - 1);
    expect(reloadSpy).not.toHaveBeenCalled();

    tick(1);
    expect(reloadSpy).toHaveBeenCalledTimes(1);
    expect(service.getExplicitLanguage()).toBe('en');
    flush();
  }));

  it('shows the hidden page after the safety delay if the reload never happens', fakeAsync(() => {
    mockWeglot();

    void service.switchLanguage('en');
    flush();

    expect(document.documentElement.classList).not.toContain('wg-translating');
  }));

  it('does not hide the page for internal restores', fakeAsync(() => {
    mockWeglot();

    void service.switchLanguage('en', false);
    flush();

    expect(document.documentElement.classList).not.toContain('wg-translating');
  }));

  it('does not reload when the same language is chosen again', fakeAsync(() => {
    mockWeglot();
    localStorage.setItem(EXPLICIT_KEY, 'en');

    void service.switchLanguage('en');
    flush();

    expect(reloadSpy).not.toHaveBeenCalled();
  }));

  it('records the choice even when Weglot did not load', fakeAsync(() => {
    window.Weglot = undefined;

    void service.switchLanguage('en');
    flush();

    expect(service.getExplicitLanguage()).toBe('en');
    expect(reloadSpy).toHaveBeenCalledTimes(1);
  }));

  it('brings Weglot back to the explicit choice when they diverge', fakeAsync(() => {
    mockWeglot();
    const originalInitialized = window.__weglotInitialized;
    window.__weglotInitialized = true;
    localStorage.setItem(EXPLICIT_KEY, 'en');
    localStorage.setItem(SELECTED_KEY, 'es');

    (service as unknown as { restorePersistedLanguageIfNeeded: () => void })
      .restorePersistedLanguageIfNeeded();
    flush();

    expect(window.Weglot?.getCurrentLang?.()).toBe('en');
    expect(localStorage.getItem(SELECTED_KEY)).toBe('en');
    expect(reloadSpy).not.toHaveBeenCalled();
    window.__weglotInitialized = originalInitialized;
  }));

  describe('while localization is off in the API', () => {
    beforeEach(() => TestBed.inject(ContentFeaturesService).setLocalizationEnabled(false));

    it('ignores the selector: no stored choice and no reload', fakeAsync(() => {
      void service.switchLanguage('en');
      flush();
      expect(service.getExplicitLanguage()).toBeNull();
      expect(reloadSpy).not.toHaveBeenCalled();
    }));

    it('does not initialize Weglot', () => {
      const initialize = jasmine.createSpy('initialize');
      window.Weglot = { initialize } as unknown as Window['Weglot'];
      service.init();
      expect(initialize).not.toHaveBeenCalled();
    });

    it('shows a page that index.html hid for a stored language', () => {
      document.documentElement.classList.add('wg-translating');
      document.documentElement.lang = 'en';
      service.showOriginalLanguage();
      expect(document.documentElement.classList.contains('wg-translating')).toBeFalse();
      expect(document.documentElement.lang).toBe('es');
    });
  });

  describe('first visit without a stored language', () => {
    let features: ContentFeaturesService;
    let originalInitialized: boolean | undefined;
    let callbacks: Record<string, (arg?: unknown) => void>;
    let browserLanguages: string[];

    const mockWeglotWithEvents = () => {
      let current = 'es';
      callbacks = {};
      window.Weglot = {
        initialize: () => undefined,
        on: (event: string, cb: (arg?: unknown) => void) => {
          callbacks[event] = cb;
        },
        switchTo: (language: string) => {
          current = language;
          callbacks['languageChanged']?.(language);
        },
        getCurrentLang: () => current,
        options: { language_from: 'es', languages: [{ language_to: 'en' }] },
      } as unknown as Window['Weglot'];
    };

    /** Arranca como lo hace AppComponent y deja que Weglot termine de restaurar. */
    const startUp = () => {
      service.init();
      tick(250);
      callbacks['initialized']?.();
      tick(2000);
      flush();
    };

    beforeEach(() => {
      features = TestBed.inject(ContentFeaturesService);
      originalInitialized = window.__weglotInitialized;
      window.__weglotInitialized = false;
      browserLanguages = ['es-ES'];
      spyOn(
        service as unknown as { readBrowserLanguages: () => readonly string[] },
        'readBrowserLanguages',
      ).and.callFake(() => browserLanguages);
      mockWeglotWithEvents();
    });

    afterEach(() => {
      window.__weglotInitialized = originalInitialized;
      document.getElementById('weglot-hide-native')?.remove();
    });

    it('shows the interface in the suggested language without making it an explicit choice', fakeAsync(() => {
      features.setSuggestedLanguage('en');

      startUp();

      expect(service.currentLanguage()).toBe('en');
      expect(service.contentLanguage()).toBe('en');
      expect(window.Weglot?.getCurrentLang?.()).toBe('en');
      expect(document.documentElement.lang).toBe('en');
      expect(localStorage.getItem(SELECTED_KEY)).toBe('en');
      expect(service.getExplicitLanguage()).toBeNull();
      expect(localStorage.getItem(EXPLICIT_KEY)).toBeNull();
      expect(reloadSpy).not.toHaveBeenCalled();
      expect(document.documentElement.classList).not.toContain('wg-translating');
    }));

    it('keeps the selector on the suggested language while Weglot still reports the original', fakeAsync(() => {
      features.setSuggestedLanguage('en');

      service.init();
      tick(250);
      callbacks['initialized']?.();

      expect(service.currentLanguage()).toBe('en');
      expect(service.contentLanguage()).toBe('en');
      tick(2000);
      flush();
    }));

    // Visitas previas con Weglot en producción dejaron 'es' guardado sin elegirlo.
    it('applies the suggestion over a language Weglot stored without an explicit choice', fakeAsync(() => {
      localStorage.setItem(SELECTED_KEY, 'es');
      localStorage.setItem(WGLANG_KEY, 'es');
      features.setSuggestedLanguage('en');

      startUp();

      expect(service.currentLanguage()).toBe('en');
      expect(service.contentLanguage()).toBe('en');
      expect(window.Weglot?.getCurrentLang?.()).toBe('en');
      expect(localStorage.getItem(SELECTED_KEY)).toBe('en');
      expect(localStorage.getItem(EXPLICIT_KEY)).toBeNull();
      expect(reloadSpy).not.toHaveBeenCalled();
    }));

    it('brings Weglot back to Spanish when it remembered another language nobody chose', fakeAsync(() => {
      localStorage.setItem(SELECTED_KEY, 'en');
      localStorage.setItem(WGLANG_KEY, 'en');
      features.setSuggestedLanguage(null);
      browserLanguages = ['es-AR'];

      startUp();

      expect(service.currentLanguage()).toBe('es');
      expect(service.contentLanguage()).toBe('es');
      expect(window.Weglot?.getCurrentLang?.()).toBe('es');
      expect(localStorage.getItem(SELECTED_KEY)).toBe('es');
      expect(localStorage.getItem(WGLANG_KEY)).toBeNull();
      expect(document.documentElement.lang).toBe('es');
      expect(reloadSpy).not.toHaveBeenCalled();
    }));

    it('lets an explicit choice win over the suggestion', fakeAsync(() => {
      localStorage.setItem(EXPLICIT_KEY, 'es');
      features.setSuggestedLanguage('en');
      browserLanguages = ['en-US'];

      startUp();

      expect(service.currentLanguage()).toBe('es');
      expect(service.contentLanguage()).toBe('es');
      expect(window.Weglot?.getCurrentLang?.()).toBe('es');
      expect(localStorage.getItem(EXPLICIT_KEY)).toBe('es');
      expect(reloadSpy).not.toHaveBeenCalled();
    }));

    it('keeps an explicit non-Spanish choice and shows the page once translated', fakeAsync(() => {
      // index.html oculta la página al arrancar por esta elección.
      document.documentElement.classList.add('wg-translating');
      localStorage.setItem(EXPLICIT_KEY, 'en');
      localStorage.setItem(SELECTED_KEY, 'es');
      features.setSuggestedLanguage('es');

      startUp();

      expect(service.currentLanguage()).toBe('en');
      expect(window.Weglot?.getCurrentLang?.()).toBe('en');
      expect(document.documentElement.classList).not.toContain('wg-translating');
      expect(reloadSpy).not.toHaveBeenCalled();
    }));

    it('falls back to the browser language when the API suggests none', fakeAsync(() => {
      features.setSuggestedLanguage(null);
      browserLanguages = ['fr-FR', 'en-US', 'es'];

      startUp();

      expect(service.currentLanguage()).toBe('en');
      expect(window.Weglot?.getCurrentLang?.()).toBe('en');
      expect(localStorage.getItem(SELECTED_KEY)).toBe('en');
      expect(service.getExplicitLanguage()).toBeNull();
      expect(reloadSpy).not.toHaveBeenCalled();
    }));

    it('stays in Spanish when neither the suggestion nor the browser is supported', fakeAsync(() => {
      features.setSuggestedLanguage('pt');
      browserLanguages = ['pt-BR', 'fr'];

      startUp();

      expect(service.currentLanguage()).toBe('es');
      expect(window.Weglot?.getCurrentLang?.()).toBe('es');
      expect(service.getExplicitLanguage()).toBeNull();
      expect(document.documentElement.lang).toBe('es');
    }));

    it('applies nothing while localization is off', fakeAsync(() => {
      features.setLocalizationEnabled(false);
      features.setSuggestedLanguage('en');
      browserLanguages = ['en-US'];
      const initialize = spyOn(window.Weglot!, 'initialize');

      startUp();

      expect(initialize).not.toHaveBeenCalled();
      expect(service.currentLanguage()).toBe('es');
      expect(service.contentLanguage()).toBe('es');
      expect(localStorage.getItem(SELECTED_KEY)).toBeNull();
      expect(document.documentElement.lang).toBe('es');
    }));
  });

  describe('supported languages', () => {
    it('ignores an explicit choice in a language the product does not offer', fakeAsync(() => {
      localStorage.setItem(EXPLICIT_KEY, 'ro');

      expect(service.getExplicitLanguage()).toBeNull();
    }));

    it('does not apply an unsupported language from the selector', fakeAsync(() => {
      mockWeglot();

      void service.switchLanguage('ro');
      flush();

      expect(service.getExplicitLanguage()).toBeNull();
      expect(localStorage.getItem(SELECTED_KEY)).toBeNull();
      expect(reloadSpy).not.toHaveBeenCalled();
    }));
  });

  it('keeps selector labels fixed in Spanish', () => {
    expect(service.getLanguageLabel('es')).toBe('Español');
    expect(service.getLanguageLabel('es-419')).toBe('Español');
    expect(service.getLanguageLabel('en')).toBe('English');
    expect(service.getLanguageLabel('pt')).toBe('PT');
  });

  describe('isServedInPageLanguage', () => {
    it('is true when the API served the language chosen for the page', () => {
      localStorage.setItem(EXPLICIT_KEY, 'en');

      expect(service.isServedInPageLanguage('en')).toBeTrue();
      expect(service.isServedInPageLanguage('en-US')).toBeTrue();
    });

    it('is false for a fallback, so Weglot can still translate it', () => {
      localStorage.setItem(EXPLICIT_KEY, 'en');

      expect(service.isServedInPageLanguage('es')).toBeFalse();
    });

    it('is false when the API did not declare a language', () => {
      expect(service.isServedInPageLanguage(null)).toBeFalse();
      expect(service.isServedInPageLanguage(undefined)).toBeFalse();
    });

    it('uses the page language when nothing was chosen', () => {
      service.currentLanguage.set('es-419');

      expect(service.isServedInPageLanguage('es')).toBeTrue();
      expect(service.isServedInPageLanguage('en')).toBeFalse();
    });
  });

  describe('contentLanguage at startup', () => {
    it('returns target language before Weglot reports when explicit language is stored', () => {
      localStorage.setItem(EXPLICIT_KEY, 'en');

      expect(service.currentLanguage()).toBe('es');
      expect(service.contentLanguage()).toBe('en');
    });

    // Weglot ya corría en producción: estas claves pueden existir sin que nadie eligiera.
    it('ignores a language Weglot stored without an explicit choice', () => {
      localStorage.setItem(SELECTED_KEY, 'en');
      localStorage.setItem(WGLANG_KEY, 'en');

      expect(service.getTargetLanguage()).toBeNull();
      expect(service.contentLanguage()).toBe('es');
    });

    it('returns currentLanguage when no target language is stored', () => {
      expect(service.contentLanguage()).toBe('es');
    });

    // Al arrancar en el original y cambiar al elegido, Weglot reporta un
    // instante el original: si contentLanguage lo siguiera, las hojas en el
    // idioma elegido perderían la marca y Weglot las retraduciría.
    it('keeps the explicit choice while Weglot reports another language', () => {
      localStorage.setItem(EXPLICIT_KEY, 'en');

      service.markWeglotReported(true);
      service.currentLanguage.set('es');

      expect(service.contentLanguage()).toBe('en');
    });

    it('follows currentLanguage while no language has been resolved', () => {
      service.currentLanguage.set('en');
      expect(service.contentLanguage()).toBe('en');

      service.markWeglotReported(true);
      service.currentLanguage.set('es');

      expect(service.contentLanguage()).toBe('es');
    });
  });

  describe('unsupported language filtering', () => {
    it('filters out unsupported languages from availableLanguages and defaults current to a supported language', () => {
      const sync = service as unknown as { setAvailableLanguages: (candidates: string[], currentLang: string) => boolean };

      sync.setAvailableLanguages(['es', 'en', 'ro'], 'ro');

      expect(service.availableLanguages()).toEqual(['es', 'en']);
      expect(service.availableLanguages()).not.toContain('ro');
      // No debe ser 'ro': debe caer en un idioma soportado ('es')
      expect(service.currentLanguage()).toBe('es');
    });

    it('falls back to es and never sets unsupported language on languageChanged event', () => {
      const callbacks: Record<string, (arg?: unknown) => void> = {};
      window.Weglot = {
        initialize: () => undefined,
        on: (event: string, cb: (arg?: unknown) => void) => {
          callbacks[event] = cb;
        },
      } as unknown as Window['Weglot'];

      (service as unknown as { listenersBound: boolean; setupWeglot: () => void }).listenersBound = false;
      (service as unknown as { setupWeglot: () => void }).setupWeglot();

      // Weglot emite languageChanged con un idioma no soportado 'ro'
      callbacks['languageChanged']?.('ro');

      expect(service.currentLanguage()).toBe('es');
      expect(document.documentElement.lang).toBe('es');
    });

    it('falls back to es and does not persist unsupported language on syncCurrentLanguageFromWeglot', () => {
      window.Weglot = {
        initialize: () => undefined,
        getCurrentLang: () => 'ro',
      } as unknown as Window['Weglot'];

      (service as unknown as { syncCurrentLanguageFromWeglot: () => void }).syncCurrentLanguageFromWeglot();

      expect(service.currentLanguage()).toBe('es');
      expect(localStorage.getItem(SELECTED_KEY)).toBeNull();
      expect(document.documentElement.lang).toBe('es');
    });
  });

  describe('dynamic <html lang> (C3)', () => {
    it('sets document.documentElement.lang to the target language at service initialization', () => {
      localStorage.setItem(EXPLICIT_KEY, 'en');
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
      const localService = TestBed.inject(WeglotLanguageService);
      expect(localService).toBeTruthy();
      expect(document.documentElement.lang).toBe('en');
    });

    it('updates document.documentElement.lang when switchLanguage is called', fakeAsync(() => {
      mockWeglot();
      void service.switchLanguage('en');
      flush();
      expect(document.documentElement.lang).toBe('en');

      void service.switchLanguage('es');
      flush();
      expect(document.documentElement.lang).toBe('es');
    }));

    it('keeps document.documentElement.lang as a supported language when an unsupported language is provided', fakeAsync(() => {
      mockWeglot();
      void service.switchLanguage('ro');
      flush();
      expect(document.documentElement.lang).toBe('es');
    }));
  });
});
