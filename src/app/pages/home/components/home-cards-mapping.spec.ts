import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { AuthService } from '@shared/services/auth.service';
import { ModalService } from '@shared/services/modal.service';
import { NavigationService } from '@shared/services/navigation.service';
import { RoleService } from '../../../services/role.service';
import { UtilsService } from '@shared/utils/utils.service';
import { PainPointsService } from './pain-points/pain-points.service';
import { PostService } from '@shared/services/posts.service';
import { SectionService } from '@shared/services/section.service';
import { GamificationService } from '@shared/services/gamification.service';
import { PostMediaType, PostSummary } from '@interfaces/post';
import { PainPointsSubscriberComponent } from './pain-points-subscriber/pain-points-subscriber.component';
import { SeleccionParaTiComponent } from './seleccion-para-ti/seleccion-para-ti.component';
import { DigitalLibraryComponent } from './digital_library/digital_library.component';
import { PainPointHomePost } from './pain-points/pain-point.model';
import { ForYouPost } from './seleccion-para-ti/seleccion-para-ti.model';
import { SeleccionParaTiService } from './seleccion-para-ti/seleccion-para-ti.service';
import { of } from 'rxjs';

describe('Home cards mapping preserves resolvedLanguage', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isUnLock: () => true } },
        { provide: ModalService, useValue: {} },
        { provide: NavigationService, useValue: {} },
        { provide: RoleService, useValue: {} },
        { provide: UtilsService, useValue: { detectDevice: () => [false, false, true] } },
        { provide: PainPointsService, useValue: { getHomeSections: () => signal([]) } },
        { provide: PostService, useValue: { getRecentResources: () => signal([]) } },
        { provide: SectionService, useValue: {} },
        { provide: GamificationService, useValue: {} },
        {
          provide: SeleccionParaTiService,
          useValue: { getForYou: () => of({ status: 'loaded', posts: [] }) },
        },
      ],
    });
  });

  it('PainPointsSubscriberComponent maps resolvedLanguage to card item', () => {
    const fixture = TestBed.createComponent(PainPointsSubscriberComponent);
    const comp = fixture.componentInstance as unknown as {
      mapToCardItem: (post: PainPointHomePost) => { resolvedLanguage?: string | null };
    };

    const mockPost: PainPointHomePost = {
      id: 101,
      title: 'Pain Point Post',
      slug: 'pp-post',
      resolvedLanguage: 'en',
    };

    const mapped = comp.mapToCardItem(mockPost);
    expect(mapped.resolvedLanguage).toBe('en');
  });

  it('SeleccionParaTiComponent maps resolvedLanguage and reason to card item', () => {
    const fixture = TestBed.createComponent(SeleccionParaTiComponent);
    const comp = fixture.componentInstance as unknown as {
      mapToCardItem: (post: ForYouPost) => {
        resolvedLanguage?: string | null;
        reason?: string | null;
        thumbnail: string | null;
        tier: string;
      };
    };

    const mockPost: ForYouPost = {
      id: 102,
      title: 'Selección Post',
      slug: 'seleccion-post',
      duration: '5:00',
      postType: { id: 1, name: PostMediaType.video },
      postDetail: { thumbnail: 'thumb.jpg' },
      category: { id: 1, name: 'C' },
      subcategory: { id: 1, name: 'S' },
      tier: { id: 1, name: 'subscribe' },
      resolvedLanguage: 'en',
      reason: 'porque te interesa Yoga',
    };

    const mapped = comp.mapToCardItem(mockPost);
    expect(mapped.resolvedLanguage).toBe('en');
    expect(mapped.reason).toBe('porque te interesa Yoga');
    expect(mapped.thumbnail).toBe('thumb.jpg');
    expect(mapped.tier).toBe('subscribe');
  });

  it('DigitalLibraryComponent maps resolvedLanguage to card item', () => {
    const fixture = TestBed.createComponent(DigitalLibraryComponent);
    const comp = fixture.componentInstance as unknown as {
      mapToCardItem: (post: any) => { resolvedLanguage?: string | null };
    };

    const mockPost = {
      id: 103,
      title: 'Digital Library Post',
      slug: 'dl-post',
      resolvedLanguage: 'en',
    };

    const mapped = comp.mapToCardItem(mockPost);
    expect(mapped.resolvedLanguage).toBe('en');
  });
});
