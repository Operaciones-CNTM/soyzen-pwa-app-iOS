import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { signal } from '@angular/core';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { PostMediaType } from '@interfaces/post';
import { ExplorarCardComponent } from './explorar-card.component';
import { ExplorarPostItem, ExplorarService } from '../../services/explorar.service';

describe('ExplorarCardComponent skipAutoTranslate', () => {
  let fixture: ComponentFixture<ExplorarCardComponent>;
  let component: ExplorarCardComponent;
  let currentLanguageSignal: ReturnType<typeof signal<string>>;

  const createMockItem = (resolvedLanguage?: string | null): ExplorarPostItem => ({
    id: 10,
    title: 'Título Explorar Test',
    slug: 'titulo-explorar-test',
    duration: '05:00',
    thumbnail: 'thumb.jpg',
    postType: PostMediaType.video,
    tier: 'guest',
    categoryName: 'Mindfulness',
    resolvedLanguage,
  });

  beforeEach(async () => {
    currentLanguageSignal = signal<string>('es');

    await TestBed.configureTestingModule({
      imports: [ExplorarCardComponent],
      providers: [
        {
          provide: ExplorarService,
          useValue: {
            getMediaUrl: (url: string | null) => url ?? '',
          },
        },
        {
          provide: WeglotLanguageService,
          useValue: {
            currentLanguage: currentLanguageSignal,
            contentLanguage: currentLanguageSignal,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ExplorarCardComponent);
    component = fixture.componentInstance;
  });

  it('marca con notranslate únicamente el h3 del título cuando resolvedLanguage coincide con el idioma activo', () => {
    fixture.componentRef.setInput('post', createMockItem('es'));
    fixture.detectChanges();

    const titleEl = fixture.debugElement.query(By.css('h3.explorar-card__title')).nativeElement as HTMLElement;
    expect(titleEl.hasAttribute('data-wg-notranslate')).toBeTrue();
    expect(titleEl.getAttribute('translate')).toBe('no');
    expect(titleEl.classList.contains('notranslate')).toBeTrue();

    // Contenedores y badges NUNCA deben marcarse
    const cardEl = fixture.debugElement.query(By.css('.explorar-card')).nativeElement as HTMLElement;
    expect(cardEl.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(cardEl.classList.contains('notranslate')).toBeFalse();

    const chips = fixture.debugElement.queryAll(By.css('.explorar-card__chip'));
    for (const chip of chips) {
      expect(chip.nativeElement.hasAttribute('data-wg-notranslate')).toBeFalse();
      expect(chip.nativeElement.classList.contains('notranslate')).toBeFalse();
    }
  });

  it('no marca el título cuando resolvedLanguage no coincide', () => {
    fixture.componentRef.setInput('post', createMockItem('en'));
    fixture.detectChanges();

    const titleEl = fixture.debugElement.query(By.css('h3.explorar-card__title')).nativeElement as HTMLElement;
    expect(titleEl.hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(titleEl.hasAttribute('translate')).toBeFalse();
    expect(titleEl.classList.contains('notranslate')).toBeFalse();
  });

  // Decisión del PO del 2026-12-02: el motivo de la recomendación no se muestra.
  // La API puede seguir enviándolo; la tarjeta nunca debe pintarlo.
  it('nunca pinta el motivo de la recomendación aunque la API lo envíe', () => {
    fixture.componentRef.setInput('post', {
      ...createMockItem('es'),
      reason: 'porque te interesa Yoga',
    });
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('.explorar-card__reason'))).toBeNull();
    const cardEl = fixture.debugElement.query(By.css('.explorar-card')).nativeElement as HTMLElement;
    expect(cardEl.textContent).not.toContain('porque te interesa Yoga');
  });

  it('tampoco pinta el motivo en la variante de lista', () => {
    fixture.componentRef.setInput('post', {
      ...createMockItem('es'),
      reason: 'porque te interesa Yoga',
    });
    fixture.componentRef.setInput('layout', 'list');
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('.explorar-card__reason'))).toBeNull();
  });
});
