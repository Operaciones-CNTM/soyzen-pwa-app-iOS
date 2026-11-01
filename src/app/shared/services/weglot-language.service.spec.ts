import { TestBed, fakeAsync, flush } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { WeglotLanguageService } from './weglot-language.service';

const SELECTED_KEY = 'weglot_selected_language';
const EXPLICIT_KEY = 'soyzen_explicit_language';

describe('WeglotLanguageService explicit language', () => {
  let service: WeglotLanguageService;
  let originalWeglot: Window['Weglot'];

  beforeEach(() => {
    originalWeglot = window.Weglot;
    localStorage.removeItem(SELECTED_KEY);
    localStorage.removeItem(EXPLICIT_KEY);

    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    service = TestBed.inject(WeglotLanguageService);
  });

  afterEach(() => {
    window.Weglot = originalWeglot;
    localStorage.removeItem(SELECTED_KEY);
    localStorage.removeItem(EXPLICIT_KEY);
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
  }));
});
