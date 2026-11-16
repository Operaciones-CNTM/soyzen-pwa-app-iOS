import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';
import { PageTitleService, pickLocalizedText } from './page-title.service';
import { WeglotLanguageService } from './weglot-language.service';

describe('pickLocalizedText', () => {
  const text = { es: 'Hola | SoyZen', en: 'Hello | SoyZen' };

  it('usa el inglés para en y sus variantes regionales', () => {
    expect(pickLocalizedText(text, 'en')).toBe('Hello | SoyZen');
    expect(pickLocalizedText(text, 'en-US')).toBe('Hello | SoyZen');
    expect(pickLocalizedText(text, 'EN_gb')).toBe('Hello | SoyZen');
  });

  it('usa el español para es, idiomas no ofrecidos o sin idioma', () => {
    expect(pickLocalizedText(text, 'es')).toBe('Hola | SoyZen');
    expect(pickLocalizedText(text, 'ro')).toBe('Hola | SoyZen');
    expect(pickLocalizedText(text, null)).toBe('Hola | SoyZen');
    expect(pickLocalizedText(text, undefined)).toBe('Hola | SoyZen');
  });

  it('recurre al español si falta el inglés', () => {
    expect(pickLocalizedText({ es: 'Hola', en: '' }, 'en')).toBe('Hola');
  });
});

describe('PageTitleService', () => {
  let service: PageTitleService;
  let title: Title;
  let meta: Meta;
  let language: ReturnType<typeof signal<string>>;
  let enabled: ReturnType<typeof signal<boolean>>;

  const pageTitle = {
    es: 'Ejercicios para el bienestar cuerpo y mente | SoyZen',
    en: 'Exercises for body and mind wellness | SoyZen',
  };
  const description = { es: 'Descripción', en: 'Description' };

  beforeEach(() => {
    language = signal('es');
    enabled = signal(true);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: WeglotLanguageService,
          useValue: { contentLanguage: language, isEnabled: enabled },
        },
      ],
    });
    service = TestBed.inject(PageTitleService);
    title = TestBed.inject(Title);
    meta = TestBed.inject(Meta);
  });

  afterEach(() => {
    meta.removeTag('name="description"');
  });

  it('pone el título y la descripción en inglés con la página en inglés', () => {
    language.set('en');
    service.setTitle(pageTitle, description);
    expect(title.getTitle()).toBe(pageTitle.en);
    expect(meta.getTag('name="description"')?.content).toBe('Description');
  });

  it('pone el título en español con la página en español', () => {
    service.setTitle(pageTitle, description);
    expect(title.getTitle()).toBe(pageTitle.es);
    expect(meta.getTag('name="description"')?.content).toBe('Descripción');
  });

  it('usa el español con el multilenguaje apagado aunque el idioma guardado sea inglés', () => {
    language.set('en');
    enabled.set(false);
    service.setTitle(pageTitle);
    expect(title.getTitle()).toBe(pageTitle.es);
  });

  it('usa tal cual un título que ya viene en el idioma servido', () => {
    language.set('en');
    service.setTitle('Respiración consciente | SoyZen');
    expect(title.getTitle()).toBe('Respiración consciente | SoyZen');
  });

  it('reaplica el último título cuando se resuelve el idioma de la página', () => {
    service.setTitle(pageTitle);
    expect(title.getTitle()).toBe(pageTitle.es);
    language.set('en');
    TestBed.flushEffects();
    expect(title.getTitle()).toBe(pageTitle.en);
  });
});
