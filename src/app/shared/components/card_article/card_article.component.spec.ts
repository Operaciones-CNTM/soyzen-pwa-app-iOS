import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { PostMediaType, PostSummary } from '@interfaces/post';
import { CardArticleComponent } from './card_article.component';

describe('CardArticleComponent skipAutoTranslate', () => {
  let fixture: ComponentFixture<CardArticleComponent>;
  let component: CardArticleComponent;
  let currentLanguageSignal: ReturnType<typeof signal<string>>;

  const createMockPost = (resolvedLanguage?: string | null): PostSummary => ({
    id: 2,
    title: 'Artículo Editorial',
    slug: 'articulo-editorial',
    duration: '07:00',
    created_at: new Date().toISOString(),
    postType: { id: 2, name: PostMediaType.blog },
    postDetail: { thumbnail: 'thumb.jpg', adsUrl: '' },
    user: { id: 1, firstname: 'Ana', lastname: 'Pérez', image: '' },
    category: { id: 1, name: 'Lectura', description: '' },
    subcategory: { id: 1, name: 'Artículos', description: '' },
    tier: { id: 1, name: 'free', description: '' },
    resolvedLanguage,
  });

  beforeEach(async () => {
    currentLanguageSignal = signal<string>('es');

    await TestBed.configureTestingModule({
      imports: [CardArticleComponent],
      providers: [
        provideRouter([]),
        { provide: MatDialog, useValue: { open: () => undefined } },
        {
          provide: WeglotLanguageService,
          useValue: {
            currentLanguage: currentLanguageSignal,
            contentLanguage: currentLanguageSignal,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CardArticleComponent);
    component = fixture.componentInstance;
  });

  it('marca con notranslate únicamente el span del título cuando resolvedLanguage coincide con el idioma activo', () => {
    fixture.componentRef.setInput('setPost', createMockPost('es'));
    fixture.componentRef.setInput('title', 'Artículo Editorial');
    fixture.componentRef.setInput('url_img', 'thumb.jpg');
    fixture.detectChanges();

    const titleEl = fixture.debugElement.query(By.css('.content-title span.title')).nativeElement as HTMLElement;
    expect(titleEl.hasAttribute('data-wg-notranslate')).toBeTrue();
    expect(titleEl.getAttribute('translate')).toBe('no');
    expect(titleEl.classList.contains('notranslate')).toBeTrue();

    // Contenedor principal jamás debe marcarse
    const cardEl = fixture.debugElement.query(By.css('.card')).nativeElement as HTMLElement;
    expect(cardEl.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(cardEl.classList.contains('notranslate')).toBeFalse();
  });

  it('no marca el título cuando resolvedLanguage no coincide con el idioma activo', () => {
    fixture.componentRef.setInput('setPost', createMockPost('en'));
    fixture.componentRef.setInput('title', 'Artículo Editorial');
    fixture.componentRef.setInput('url_img', 'thumb.jpg');
    fixture.detectChanges();

    const titleEl = fixture.debugElement.query(By.css('.content-title span.title')).nativeElement as HTMLElement;
    expect(titleEl.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(titleEl.hasAttribute('translate')).toBeFalse();
    expect(titleEl.classList.contains('notranslate')).toBeFalse();
  });

  describe('versión automática de la API', () => {
    const titleOf = (): HTMLElement =>
      fixture.debugElement.query(By.css('.content-title span.title')).nativeElement as HTMLElement;

    it('no deja que Weglot retraduzca una versión automática servida en el idioma de la página', () => {
      currentLanguageSignal.set('en');
      fixture.componentRef.setInput('setPost', { ...createMockPost('en'), translationSource: 'auto' } satisfies PostSummary);
      fixture.componentRef.setInput('title', 'Editorial Article');
      fixture.componentRef.setInput('url_img', 'thumb.jpg');
      fixture.detectChanges();

      expect(titleOf().hasAttribute('data-wg-notranslate')).toBeTrue();
      expect(titleOf().getAttribute('translate')).toBe('no');
    });

    it('deja que Weglot traduzca en pantalla un blog que aún no tiene versión en ese idioma', () => {
      currentLanguageSignal.set('en');
      fixture.componentRef.setInput('setPost', createMockPost('es'));
      fixture.componentRef.setInput('title', 'Artículo Editorial');
      fixture.componentRef.setInput('url_img', 'thumb.jpg');
      fixture.detectChanges();

      expect(titleOf().hasAttribute('data-wg-notranslate')).toBeFalse();
    });
  });
});

