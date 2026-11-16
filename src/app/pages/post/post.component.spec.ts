import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { SectionService } from '@shared/services/section.service';
import { AuthService } from '@services/auth.service';
import { SubscriptionNavigationService } from '@services/subscription-navigation.service';
import { RoleService } from '../../services/role.service';
import { GamificationService } from '@shared/services/gamification.service';
import { Post, PostMediaType } from '@interfaces/post';
import PostComponent from './post.component';

describe('PostComponent skipAutoTranslate', () => {
  let fixture: ComponentFixture<PostComponent>;
  let component: PostComponent;
  let currentLanguageSignal: ReturnType<typeof signal<string>>;

  const createMockPost = (resolvedLanguage?: string | null, servedLanguage?: string | null): Post => ({
    id: 99,
    title: 'Título Post Detalle',
    description: 'Descripción editorial',
    duration: '08:00',
    orderSection: 1,
    countLikes: 5,
    countViews: 10,
    likeMe: false,
    category: { id: 1, name: 'Calma', description: '' },
    subcategory: { id: 1, name: 'Respiración', description: '' },
    postType: { id: 1, name: PostMediaType.blog },
    tier: { id: 1, name: 'free', description: '' },
    feedbacks: [],
    user: { id: 1, firstname: 'Ana', lastname: 'Pérez', image: '' } as any,
    date: new Date(),
    postDetail: {
      id: 1,
      content: '<p>Contenido del blog editorial</p>',
      videoUrl: '',
      imageUrl: '',
      audioUrl: '',
      thumbnail: 'thumb.jpg',
      coverMobile: '',
      coverWeb: '',
      date: new Date().toISOString(),
      adsUrl: '',
    },
    created_at: new Date().toISOString(),
    slug: 'titulo-post-detalle',
    prevSlug: '',
    nextSlug: '',
    servedLanguage,
    resolvedLanguage,
  });

  beforeEach(async () => {
    currentLanguageSignal = signal<string>('es');

    await TestBed.configureTestingModule({
      imports: [PostComponent],
      providers: [
        provideRouter([]),
        { provide: MatSnackBar, useValue: { open: () => undefined } },
        { provide: MatDialog, useValue: { open: () => undefined } },
        { provide: SectionService, useValue: { getPostBySlug: () => of(createMockPost('es')) } },
        { provide: SubscriptionNavigationService, useValue: { navigateToSubscription: () => undefined } },
        { provide: AuthService, useValue: { isUnLock: () => true, getRole: () => 'subscribe' } },
        { provide: RoleService, useValue: { getRole: () => 'subscribe' } },
        { provide: GamificationService, useValue: { trackStreakEvent: () => undefined } },
        {
          provide: ActivatedRoute,
          useValue: {
            params: of({ slug: 'titulo-post-detalle' }),
            snapshot: { params: { slug: 'titulo-post-detalle' } },
          },
        },
        {
          provide: WeglotLanguageService,
          useValue: {
            currentLanguage: currentLanguageSignal,
            contentLanguage: currentLanguageSignal,
            isEnabled: signal(true),
            isServedInPageLanguage: () => true,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PostComponent);
    component = fixture.componentInstance;
  });

  it('marca con notranslate únicamente el span del título y el p del contenido cuando coincide el idioma', () => {
    component.post.set(createMockPost('es'));
    component.loading = false;
    fixture.detectChanges();

    const titleEl = fixture.debugElement.query(By.css('.info span')).nativeElement as HTMLElement;
    expect(titleEl.hasAttribute('data-wg-notranslate')).toBeTrue();
    expect(titleEl.getAttribute('translate')).toBe('no');
    expect(titleEl.classList.contains('notranslate')).toBeTrue();

    const contentEl = fixture.debugElement.query(By.css('p.no-global-styles')).nativeElement as HTMLElement;
    expect(contentEl.hasAttribute('data-wg-notranslate')).toBeTrue();
    expect(contentEl.getAttribute('translate')).toBe('no');
    expect(contentEl.classList.contains('notranslate')).toBeTrue();

    // Contenedores jamás deben marcarse
    const bodyEl = fixture.debugElement.query(By.css('.body-post')).nativeElement as HTMLElement;
    expect(bodyEl.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(bodyEl.classList.contains('notranslate')).toBeFalse();
  });

  it('usa servedLanguage como fallback cuando resolvedLanguage no está definido', () => {
    component.post.set(createMockPost(null, 'es'));
    component.loading = false;
    fixture.detectChanges();

    const titleEl = fixture.debugElement.query(By.css('.info span')).nativeElement as HTMLElement;
    expect(titleEl.hasAttribute('data-wg-notranslate')).toBeTrue();
  });

  it('no marca los elementos si los idiomas no coinciden', () => {
    component.post.set(createMockPost('en', 'en'));
    component.loading = false;
    fixture.detectChanges();

    const titleEl = fixture.debugElement.query(By.css('.info span')).nativeElement as HTMLElement;
    expect(titleEl.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(titleEl.classList.contains('notranslate')).toBeFalse();
  });
});
