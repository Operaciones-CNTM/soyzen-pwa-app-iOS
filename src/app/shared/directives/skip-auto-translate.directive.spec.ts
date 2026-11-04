import { Component, WritableSignal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { SkipAutoTranslateDirective } from './skip-auto-translate.directive';

@Component({
  standalone: true,
  imports: [SkipAutoTranslateDirective],
  template: `
    <h2 id="dynamic-target" [appSkipAutoTranslate]="resolvedLang">Título dinámico</h2>
    <span id="pre-existing-class" class="notranslate" [appSkipAutoTranslate]="resolvedLang">Clase preexistente</span>
  `,
})
class TestHostComponent {
  resolvedLang: string | null | undefined = 'es';
}

describe('SkipAutoTranslateDirective', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let hostComponent: TestHostComponent;
  let currentLanguageSignal: WritableSignal<string>;

  beforeEach(async () => {
    currentLanguageSignal = signal<string>('es');

    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [
        {
          provide: WeglotLanguageService,
          useValue: {
            currentLanguage: currentLanguageSignal,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    hostComponent = fixture.componentInstance;
  });

  const getDynamicEl = (): HTMLElement =>
    fixture.debugElement.query(By.css('#dynamic-target')).nativeElement;

  const getPreExistingEl = (): HTMLElement =>
    fixture.debugElement.query(By.css('#pre-existing-class')).nativeElement;

  it('aplica data-wg-notranslate, translate="no" y clase notranslate cuando coincide la base', () => {
    hostComponent.resolvedLang = 'es-419';
    currentLanguageSignal.set('es');
    fixture.detectChanges();

    const el = getDynamicEl();
    expect(el.hasAttribute('data-wg-notranslate')).toBeTrue();
    expect(el.getAttribute('translate')).toBe('no');
    expect(el.classList.contains('notranslate')).toBeTrue();
  });

  it('remueve los atributos y la clase cuando el idioma servido es distinto al activo', () => {
    // Primero coincide y aplica
    hostComponent.resolvedLang = 'es';
    currentLanguageSignal.set('es');
    fixture.detectChanges();

    let el = getDynamicEl();
    expect(el.hasAttribute('data-wg-notranslate')).toBeTrue();

    // Cambia a idioma distinto
    currentLanguageSignal.set('en');
    fixture.detectChanges();

    el = getDynamicEl();
    expect(el.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(el.hasAttribute('translate')).toBeFalse();
    expect(el.classList.contains('notranslate')).toBeFalse();
  });

  it('no aplica atributos si resolvedLanguage es null, undefined o vacío', () => {
    currentLanguageSignal.set('es');

    hostComponent.resolvedLang = null;
    fixture.detectChanges();
    let el = getDynamicEl();
    expect(el.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(el.hasAttribute('translate')).toBeFalse();
    expect(el.classList.contains('notranslate')).toBeFalse();

    hostComponent.resolvedLang = undefined;
    fixture.detectChanges();
    el = getDynamicEl();
    expect(el.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(el.hasAttribute('translate')).toBeFalse();
    expect(el.classList.contains('notranslate')).toBeFalse();

    hostComponent.resolvedLang = '';
    fixture.detectChanges();
    el = getDynamicEl();
    expect(el.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(el.hasAttribute('translate')).toBeFalse();
    expect(el.classList.contains('notranslate')).toBeFalse();
  });

  it('reacciona dinámicamente cuando el signal currentLanguage cambia de valor', () => {
    hostComponent.resolvedLang = 'en';
    currentLanguageSignal.set('es');
    fixture.detectChanges();

    const el = getDynamicEl();
    expect(el.hasAttribute('data-wg-notranslate')).toBeFalse();

    // Cambia el idioma activo a 'en' (ahora coincide con el resolvedLanguage)
    currentLanguageSignal.set('en');
    fixture.detectChanges();
    expect(el.hasAttribute('data-wg-notranslate')).toBeTrue();
    expect(el.getAttribute('translate')).toBe('no');
    expect(el.classList.contains('notranslate')).toBeTrue();

    // Vuelve a 'es' (deja de coincidir)
    currentLanguageSignal.set('es');
    fixture.detectChanges();
    expect(el.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(el.hasAttribute('translate')).toBeFalse();
    expect(el.classList.contains('notranslate')).toBeFalse();
  });

  it('no remueve la clase notranslate preexistente del template al dejar de coincidir', () => {
    const el = getPreExistingEl();
    expect(el.classList.contains('notranslate')).toBeTrue();

    // Idioma coincide
    hostComponent.resolvedLang = 'es';
    currentLanguageSignal.set('es');
    fixture.detectChanges();

    expect(el.hasAttribute('data-wg-notranslate')).toBeTrue();
    expect(el.getAttribute('translate')).toBe('no');
    expect(el.classList.contains('notranslate')).toBeTrue();

    // Cambia a idioma distinto: debe retirar data-wg-notranslate y translate, pero mantener notranslate
    currentLanguageSignal.set('en');
    fixture.detectChanges();

    expect(el.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(el.hasAttribute('translate')).toBeFalse();
    expect(el.classList.contains('notranslate')).toBeTrue();
  });
});
