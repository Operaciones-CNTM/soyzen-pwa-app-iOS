import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { LanguageSwitcherComponent } from './language-switcher.component';

describe('LanguageSwitcherComponent accessibility', () => {
  let fixture: ComponentFixture<LanguageSwitcherComponent>;
  let element: HTMLElement;
  const isEnabled = signal(true);

  beforeEach(() => {
    isEnabled.set(true);
    TestBed.configureTestingModule({
      imports: [LanguageSwitcherComponent],
      providers: [
        {
          provide: WeglotLanguageService,
          useValue: {
            isEnabled: isEnabled,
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

  it('defaults to the unchanged player variant', () => {
    expect(element.classList.contains('player')).toBeTrue();
    expect(element.classList.contains('mobile')).toBeFalse();
  });

  for (const variant of ['header', 'paywall', 'player']) {
    it(`applies ${variant} and mobile classes to host, wrapper and button`, () => {
      fixture.componentRef.setInput('variant', variant);
      fixture.componentRef.setInput('mobile', true);
      fixture.detectChanges();
      expect(element.classList.contains(variant)).toBeTrue();
      expect(element.classList.contains('mobile')).toBeTrue();
      expect(element.querySelector('.language-switcher-wrapper.mobile')).not.toBeNull();
      expect(element.querySelector('.language-switcher.mobile')).not.toBeNull();
      fixture.componentRef.setInput('mobile', false);
      fixture.detectChanges();
      expect(element.classList.contains('mobile')).toBeFalse();
    });
  }

  it('keeps separate instances open independently', () => {
    const second = TestBed.createComponent(LanguageSwitcherComponent);
    second.detectChanges();
    toggle().click();
    fixture.detectChanges();
    second.detectChanges();
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(second.nativeElement.querySelector('.language-switcher').getAttribute('aria-expanded')).toBe('false');
    second.nativeElement.querySelector('.language-switcher').click();
    fixture.detectChanges();
    second.detectChanges();
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(second.nativeElement.querySelector('.language-switcher').getAttribute('aria-expanded')).toBe('true');
    second.destroy();
  });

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

  it('hides itself while localization is off in the API', () => {
    isEnabled.set(false);
    fixture.detectChanges();

    expect(element.style.display).toBe('none');

    isEnabled.set(true);
    fixture.detectChanges();

    expect(element.style.display).toBe('');
  });

  it('closes with Escape', () => {
    toggle().click();
    fixture.detectChanges();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(toggle().getAttribute('aria-expanded')).toBe('false');
  });
});
