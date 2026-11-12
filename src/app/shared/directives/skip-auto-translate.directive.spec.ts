import { AfterViewInit, Component, WritableSignal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { SkipAutoTranslateDirective } from './skip-auto-translate.directive';

@Component({
  standalone: true,
  imports: [SkipAutoTranslateDirective],
  template: `
    <h2 id="sync-render-pass" [appSkipAutoTranslate]="resolvedLang">
      <span>Contenido</span>
    </h2>
  `,
})
class SyncRenderTestComponent implements AfterViewInit {
  resolvedLang = 'es';
  attrAtViewInit: string | null = null;
  classAtViewInit = false;

  ngAfterViewInit(): void {
    const el = document.getElementById('sync-render-pass');
    this.attrAtViewInit = el?.getAttribute('data-wg-notranslate') ?? null;
    this.classAtViewInit = el?.classList.contains('notranslate') ?? false;
  }
}

@Component({
  standalone: true,
  imports: [SkipAutoTranslateDirective],
  template: `
    <h2 id="dynamic-target" [appSkipAutoTranslate]="resolvedLang">Título dinámico</h2>
    <span id="pre-existing-class" class="notranslate" [appSkipAutoTranslate]="resolvedLang">Clase preexistente</span>
    <span id="pre-existing-translate" translate="yes" [appSkipAutoTranslate]="resolvedLang">Translate yes</span>
    <span id="pre-existing-wg-attr" data-wg-notranslate="custom" [appSkipAutoTranslate]="resolvedLang">Custom wg attr</span>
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

  it('reacciona dinámicamente cuando solo el input resolvedLanguage cambia con currentLanguage fijo', () => {
    currentLanguageSignal.set('es');
    hostComponent.resolvedLang = 'en';
    fixture.detectChanges();

    const el = getDynamicEl();
    expect(el.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(el.hasAttribute('translate')).toBeFalse();
    expect(el.classList.contains('notranslate')).toBeFalse();

    hostComponent.resolvedLang = 'es';
    fixture.detectChanges();
    expect(el.hasAttribute('data-wg-notranslate')).toBeTrue();
    expect(el.getAttribute('translate')).toBe('no');
    expect(el.classList.contains('notranslate')).toBeTrue();

    hostComponent.resolvedLang = 'fr';
    fixture.detectChanges();
    expect(el.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(el.hasAttribute('translate')).toBeFalse();
    expect(el.classList.contains('notranslate')).toBeFalse();
  });

  it('restaura exactamente el valor previo de translate="yes" y data-wg-notranslate al dejar de coincidir', () => {
    const translateEl = fixture.debugElement.query(By.css('#pre-existing-translate')).nativeElement as HTMLElement;
    const wgEl = fixture.debugElement.query(By.css('#pre-existing-wg-attr')).nativeElement as HTMLElement;

    expect(translateEl.getAttribute('translate')).toBe('yes');
    expect(wgEl.getAttribute('data-wg-notranslate')).toBe('custom');

    // Coincide el idioma ('es') -> se bloquea
    hostComponent.resolvedLang = 'es';
    currentLanguageSignal.set('es');
    fixture.detectChanges();

    expect(translateEl.getAttribute('translate')).toBe('no');
    expect(translateEl.getAttribute('data-wg-notranslate')).toBe('');
    expect(wgEl.getAttribute('data-wg-notranslate')).toBe('');
    expect(wgEl.getAttribute('translate')).toBe('no');

    // Deja de coincidir ('en') -> se debe restaurar el valor original exacto
    currentLanguageSignal.set('en');
    fixture.detectChanges();

    expect(translateEl.getAttribute('translate')).toBe('yes');
    expect(translateEl.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(wgEl.getAttribute('data-wg-notranslate')).toBe('custom');
    expect(wgEl.hasAttribute('translate')).toBeFalse();
  });

  it('usa contentLanguage del servicio para evitar marcar un post en el idioma de arranque antes de que Weglot reporte', async () => {
    const contentLanguageSignal = signal<string>('en');
    const localCurrentLangSignal = signal<string>('es');

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
      providers: [
        {
          provide: WeglotLanguageService,
          useValue: {
            currentLanguage: localCurrentLangSignal,
            contentLanguage: contentLanguageSignal,
          },
        },
      ],
    }).compileComponents();

    const localFixture = TestBed.createComponent(TestHostComponent);
    const localHost = localFixture.componentInstance;
    localHost.resolvedLang = 'es';
    localFixture.detectChanges();

    const el = localFixture.debugElement.query(By.css('#dynamic-target')).nativeElement as HTMLElement;
    // Si usara currentLanguage ('es'), coincidiría con resolvedLang 'es' y marcaría notranslate erróneamente al arrancar.
    // Al usar contentLanguage ('en'), sabe que el idioma de destino es 'en' y NO debe marcarlo como notranslate.
    expect(el.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(el.hasAttribute('translate')).toBeFalse();
    expect(el.classList.contains('notranslate')).toBeFalse();
  });

  it('aplica atributos sincrónicamente en el mismo pase de renderizado durante AfterViewInit sin esperar a un effect diferido', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [SyncRenderTestComponent],
      providers: [
        {
          provide: WeglotLanguageService,
          useValue: {
            currentLanguage: signal('es'),
            contentLanguage: signal('es'),
          },
        },
      ],
    }).compileComponents();

    const syncFixture = TestBed.createComponent(SyncRenderTestComponent);
    syncFixture.detectChanges();

    const comp = syncFixture.componentInstance;
    // Si se usa effect(), en AfterViewInit (durante el render pass inicial) los atributos aún son null/false
    expect(comp.attrAtViewInit).toBe('');
    expect(comp.classAtViewInit).toBeTrue();
  });
});
