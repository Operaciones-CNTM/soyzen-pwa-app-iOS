import { CommonModule } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  effect,
  ElementRef,
  HostListener,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { AuthService, Roles } from '@shared/services/auth.service';
import { GamificationService } from '@shared/services/gamification.service';
import { ModalService } from '@shared/services/modal.service';
import { NavigationService } from '@shared/services/navigation.service';
import { SectionService } from '@shared/services/section.service';
import { RoleService } from '../../../../services/role.service';
import { UtilsService } from '@shared/utils/utils.service';
import { StreakStatusCardComponent } from '@shared/components/streak-status-card/streak-status-card.component';
import { GamificationCardState } from '@shared/enums/gamification.enum';
import { PostMediaType, PostSummary } from '@interfaces/post';
import {
  ExplorarPostItem,
} from '../../../explorar/services/explorar.service';
import { ExplorarCardComponent } from '../../../explorar/components/explorar-card/explorar-card.component';
import { MOOD_ZEN_SECTION_NAME } from './seleccion-para-ti.constants';

@Component({
  selector: 'app-seleccion-para-ti',
  standalone: true,
  imports: [CommonModule, ExplorarCardComponent, StreakStatusCardComponent],
  templateUrl: './seleccion-para-ti.component.html',
  styleUrls: ['./seleccion-para-ti.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SeleccionParaTiComponent implements OnInit {
  private readonly sectionService = inject(SectionService);
  private readonly roleService = inject(RoleService);
  private readonly authService = inject(AuthService);
  private readonly gamificationService = inject(GamificationService);
  private readonly modalService = inject(ModalService);
  private readonly navigationService = inject(NavigationService);
  private readonly utilsService = inject(UtilsService);
  private readonly injector = inject(Injector);

  private readonly swiperRef = viewChild<ElementRef<HTMLElement>>('swiper');

  readonly isMobile = signal(false);

  readonly isSubscriber = computed(
    () => this.roleService.roleSignal() === Roles.SUBSCRIBE,
  );

  /** Misma condición que Tu Espacio: usuario autenticado. */
  readonly showGamification = computed(() => this.authService.isAuthenticated());

  readonly streakCount = computed(
    () =>
      this.gamificationService.gamificationState()?.streak?.currentCount ?? 0,
  );

  readonly gamificationCardState = computed(
    () =>
      this.gamificationService.gamificationState()?.cardState ??
      GamificationCardState.NEW,
  );

  readonly posts = computed<ExplorarPostItem[]>(() => {
    const section = this.sectionService
      .sectionData()
      .sections?.find((item) => item?.name === MOOD_ZEN_SECTION_NAME);
    if (!section?.posts?.length) {
      return [];
    }
    return section.posts
      .filter((post) => post?.postType?.name !== PostMediaType.ads)
      .map((post) => this.mapToCardItem(post));
  });

  readonly shouldShow = computed(() => {
    if (!this.isSubscriber()) {
      return false;
    }
    const hasPosts = this.posts().length > 0;
    const showMobileGamification = this.isMobile() && this.showGamification();
    return hasPosts || showMobileGamification;
  });

  readonly showMobileGamification = computed(
    () => this.isMobile() && this.showGamification(),
  );

  constructor() {
    effect(() => {
      const count = this.posts().length;
      if (count <= 0) {
        return;
      }
      afterNextRender(() => this.refreshSwiper(), { injector: this.injector });
    });
  }

  ngOnInit(): void {
    this.updateViewport();
  }

  @HostListener('window:resize')
  onResize(): void {
    this.updateViewport();
    afterNextRender(() => this.refreshSwiper(), { injector: this.injector });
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

  trackById(_index: number, post: ExplorarPostItem): number {
    return post.id;
  }

  private updateViewport(): void {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile || window.innerWidth < 768);
  }

  private refreshSwiper(): void {
    const swiperEl = this.swiperRef()?.nativeElement as
      | (HTMLElement & {
          swiper?: { update: () => void; updateSize: () => void };
        })
      | undefined;
    if (!swiperEl?.swiper) {
      return;
    }
    swiperEl.swiper.updateSize();
    swiperEl.swiper.update();
  }

  private mapToCardItem(post: PostSummary): ExplorarPostItem {
    return {
      id: post.id,
      title: post.title,
      slug: post.slug,
      duration: post.duration || null,
      thumbnail: post.postDetail?.thumbnail ?? null,
      postType: post.postType?.name ?? PostMediaType.video,
      tier: post.tier?.name ?? Roles.GUEST,
      categoryName: post.category?.name,
      subcategoryId: post.subcategory?.id ?? null,
      resolvedLanguage: post.resolvedLanguage ?? null,
    };
  }
}
