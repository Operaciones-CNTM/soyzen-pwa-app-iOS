import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { LanguageSwitcherComponent } from './language-switcher.component';

describe('LanguageSwitcherComponent accessibility', () => {
  let fixture: ComponentFixture<LanguageSwitcherComponent>;
  let element: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LanguageSwitcherComponent],
      providers: [
        {
          provide: WeglotLanguageService,
          useValue: {
            currentLanguage: signal('es'),
            availableLanguages: signal(['es', 'en']),
            getLanguageLabel: (language: string) => (language === 'es' ? 'Español' : 'English'),
            switchLanguage: () => Promise.resolve(),
          },
        },
      ],
    });
    fixture = TestBed.createComponent(LanguageSwitcherComponent);
    element = fixture.nativeElement;
    fixture.detectChanges();
  });

  const toggle = () => element.querySelector<HTMLButtonElement>('.language-switcher')!;
  const dropdown = () => element.querySelector<HTMLElement>('.language-dropdown')!;

  it('keeps the closed menu out of the tab order and the accessibility tree', () => {
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(dropdown().hasAttribute('inert')).toBeTrue();
  });

  it('exposes the open state and the active language', () => {
    toggle().click();
    fixture.detectChanges();

    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(dropdown().hasAttribute('inert')).toBeFalse();
    const options = Array.from(element.querySelectorAll<HTMLElement>('.language-option'));
    expect(options.map((option) => option.getAttribute('lang'))).toEqual(['es', 'en']);
    expect(options.map((option) => option.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
  });

  it('closes with Escape', () => {
    toggle().click();
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(toggle().getAttribute('aria-expanded')).toBe('false');
  });
});
