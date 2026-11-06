import { CommonModule } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  effect,
  HostListener,
  inject,
  Injector,
  OnInit,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { AuthService, Roles } from '@shared/services/auth.service';
import { ModalService } from '@shared/services/modal.service';
import { NavigationService } from '@shared/services/navigation.service';
import { RoleService } from '../../../../services/role.service';
import { UtilsService } from '@shared/utils/utils.service';
import { PostMediaType, PostSummary } from '@interfaces/post';
import {
  ExplorarPostItem,
} from '../../../explorar/services/explorar.service';
import { ExplorarCardComponent } from '../../../explorar/components/explorar-card/explorar-card.component';
import {
  PainPointHomePost,
  PainPointHomeSection,
} from '../pain-points/pain-point.model';
import { PainPointsService } from '../pain-points/pain-points.service';

const MIN_POSTS_PER_SECTION = 3;

interface PainPointDisplaySection {
  id: number;
  name: string;
  slug: string;
  posts: ExplorarPostItem[];
}

@Component({
  selector: 'app-pain-points-subscriber',
  standalone: true,
  imports: [CommonModule, ExplorarCardComponent],
  templateUrl: './pain-points-subscriber.component.html',
  styleUrls: ['./pain-points-subscriber.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class PainPointsSubscriberComponent implements OnInit {
  private readonly painPointsService = inject(PainPointsService);
  private readonly roleService = inject(RoleService);
  private readonly authService = inject(AuthService);
  private readonly modalService = inject(ModalService);
  private readonly navigationService = inject(NavigationService);
  private readonly utilsService = inject(UtilsService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  private readonly sections = signal<PainPointHomeSection[]>([]);
  private readonly fetched = signal(false);
  readonly loading = signal(true);
  readonly isMobile = signal(false);

  readonly isSubscriber = computed(
    () => this.roleService.roleSignal() === Roles.SUBSCRIBE,
  );

  readonly displaySections = computed<PainPointDisplaySection[]>(() =>
    this.sections()
      .filter((section) => (section.posts?.length ?? 0) >= MIN_POSTS_PER_SECTION)
      .map((section) => ({
        id: section.id,
        name: section.name,
        slug: section.slug,
        posts: this.mapPosts(section),
      })),
  );

  readonly shouldShow = computed(
    () =>
      this.isSubscriber() &&
      !this.loading() &&
      this.displaySections().length > 0,
  );

  constructor() {
    effect(() => {
      const isSubscriber = this.isSubscriber();
      if (!isSubscriber) {
        this.sections.set([]);
        this.loading.set(false);
        this.fetched.set(false);
        return;
      }
      if (this.fetched()) {
        return;
      }
      this.loadSections();
    }, { allowSignalWrites: true });

    effect(() => {
      const count = this.displaySections().length;
      if (count <= 0) {
        return;
      }
      afterNextRender(() => this.refreshSwipers(), { injector: this.injector });
    });
  }

  ngOnInit(): void {
    this.updateViewport();
  }

  @HostListener('window:resize')
  onResize(): void {
    this.updateViewport();
    afterNextRender(() => this.refreshSwipers(), { injector: this.injector });
  }

  openPost(post: ExplorarPostItem): void {
    const mockPost = {
      tier: { name: post.tier } as { name: string },
    } as PostSummary;

    if (!this.authService.isUnLock(mockPost)) {
      this.modalService.openSubscriptionModal();
      return;
    }

    this.navigationService.navigateToContent({
      id: String(post.id),
      title: post.title,
      category: post.categoryName ?? '',
      thumbnail: post.thumbnail ?? '',
      slug: post.slug,
      posttype: post.postType as PostMediaType,
      tier: post.tier,
    });
  }

  openPainPoint(section: PainPointDisplaySection): void {
    if (!section?.slug) {
      return;
    }
    localStorage.setItem('goback', `home/pain-point/${section.slug}`);
    void this.router.navigate(['/home/pain-point', section.slug], {
      state: { painPointName: section.name },
    });
  }

  trackBySectionId(_index: number, section: PainPointDisplaySection): number {
    return section.id;
  }

  trackByPostId(_index: number, post: ExplorarPostItem): number {
    return post.id;
  }

  private loadSections(): void {
    this.loading.set(true);
    this.fetched.set(true);
    this.painPointsService.getForHomeSubscriber().subscribe({
      next: (data) => {
        this.sections.set(Array.isArray(data) ? data : []);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('[pain-points-subscriber] home fetch failed', err);
        this.sections.set([]);
        this.loading.set(false);
        this.fetched.set(false);
      },
    });
  }

  private mapPosts(section: PainPointHomeSection): ExplorarPostItem[] {
    return (section.posts ?? [])
      .filter((post) => post?.postType?.name !== PostMediaType.ads)
      .map((post) => this.mapToCardItem(post));
  }

  private mapToCardItem(post: PainPointHomePost): ExplorarPostItem {
    const tierName =
      typeof post.tier === 'string' ? post.tier : post.tier?.name;
    return {
      id: post.id,
      title: post.title,
      slug: post.slug,
      duration: post.duration || null,
      thumbnail: post.postDetail?.thumbnail ?? null,
      postType: post.postType?.name ?? PostMediaType.video,
      tier: tierName ?? Roles.GUEST,
      categoryName: post.category?.name,
      subcategoryId: post.subcategory?.id ?? null,
      resolvedLanguage: post.resolvedLanguage ?? null,
    };
  }

  private updateViewport(): void {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile || window.innerWidth < 768);
  }

  private refreshSwipers(): void {
    const nodes = document.querySelectorAll(
      'app-pain-points-subscriber swiper-container',
    );
    nodes.forEach((el) => {
      const swiperEl = el as HTMLElement & {
        swiper?: { update: () => void; updateSize: () => void };
      };
      if (!swiperEl.swiper) {
        return;
      }
      swiperEl.swiper.updateSize();
      swiperEl.swiper.update();
    });
  }
}
