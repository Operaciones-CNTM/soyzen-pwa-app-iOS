import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { Router } from '@angular/router';
import { signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { AuthService } from '@services/auth.service';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { PostMediaType, PostSummary } from '@interfaces/post';
import { CardComponent } from './card.component';

describe('CardComponent skipAutoTranslate', () => {
  let fixture: ComponentFixture<CardComponent>;
  let component: CardComponent;
  let currentLanguageSignal: ReturnType<typeof signal<string>>;

  const createMockPost = (resolvedLanguage?: string | null): PostSummary => ({
    id: 1,
    title: 'Post de prueba editorial',
    slug: 'post-de-prueba',
    duration: '10:00',
    created_at: new Date().toISOString(),
    postType: { id: 1, name: PostMediaType.video },
    postDetail: { thumbnail: 'thumb.jpg', adsUrl: '' },
    user: { id: 1, firstname: 'Ana', lastname: 'Pérez', image: '' },
    category: { id: 1, name: 'Bienestar', description: '' },
    subcategory: { id: 1, name: 'Meditación', description: '' },
    tier: { id: 1, name: 'free', description: '' },
    resolvedLanguage,
  });

  beforeEach(async () => {
    currentLanguageSignal = signal<string>('es');

    await TestBed.configureTestingModule({
      imports: [CardComponent],
      providers: [
        provideRouter([]),
        { provide: MatDialog, useValue: { open: () => undefined } },
        { provide: AuthService, useValue: { getRole: () => 'subscribe', isUnLock: () => true } },
        {
          provide: WeglotLanguageService,
          useValue: {
            currentLanguage: currentLanguageSignal,
            contentLanguage: currentLanguageSignal,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CardComponent);
    component = fixture.componentInstance;
  });

  it('marca con notranslate únicamente el h2 del título cuando resolvedLanguage coincide con el idioma activo', () => {
    fixture.componentRef.setInput('setPost', createMockPost('es'));
    fixture.detectChanges();

    const titleEl = fixture.debugElement.query(By.css('h2')).nativeElement as HTMLElement;
    expect(titleEl.hasAttribute('data-wg-notranslate')).toBeTrue();
    expect(titleEl.getAttribute('translate')).toBe('no');
    expect(titleEl.classList.contains('notranslate')).toBeTrue();

    // Contenedores y badges NUNCA deben marcarse
    const cardEl = fixture.debugElement.query(By.css('.card')).nativeElement as HTMLElement;
    expect(cardEl.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(cardEl.classList.contains('notranslate')).toBeFalse();

    const chipEl = fixture.debugElement.query(By.css('.chip'));
    if (chipEl) {
      expect(chipEl.nativeElement.hasAttribute('data-wg-notranslate')).toBeFalse();
      expect(chipEl.nativeElement.classList.contains('notranslate')).toBeFalse();
    }
  });

  it('no marca el título cuando resolvedLanguage no coincide con el idioma activo', () => {
    fixture.componentRef.setInput('setPost', createMockPost('en'));
    fixture.detectChanges();

    const titleEl = fixture.debugElement.query(By.css('h2')).nativeElement as HTMLElement;
    expect(titleEl.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(titleEl.hasAttribute('translate')).toBeFalse();
    expect(titleEl.classList.contains('notranslate')).toBeFalse();
  });

  it('opens an unlocked blog by ID even when its slug has no category segments', () => {
    const post = createMockPost('en');
    post.postType = { id: 3, name: PostMediaType.blog };
    post.slug = 'meditacion-sub-eso-eng';
    fixture.componentRef.setInput('setPost', post);
    const navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    component.openDialog();
    expect(navigate).toHaveBeenCalledWith(['/home/post', post.id]);
  });
});
