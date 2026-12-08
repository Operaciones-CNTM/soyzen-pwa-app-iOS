import { CommonModule } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  effect,
  ElementRef,
  HostListener,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService, Roles } from '@shared/services/auth.service';
import { GamificationService } from '@shared/services/gamification.service';
import { ModalService } from '@shared/services/modal.service';
import { NavigationService } from '@shared/services/navigation.service';
import { RoleService } from '../../../../services/role.service';
import { UtilsService } from '@shared/utils/utils.service';
import { StreakStatusCardComponent } from '@shared/components/streak-status-card/streak-status-card.component';
import { GamificationCardState } from '@shared/enums/gamification.enum';
import { PostMediaType, PostSummary } from '@interfaces/post';
import {
  ExplorarPostItem,
} from '../../../explorar/services/explorar.service';
import { ExplorarCardComponent } from '../../../explorar/components/explorar-card/explorar-card.component';
import { ForYouPost, ForYouResult } from './seleccion-para-ti.model';
import { SeleccionParaTiService } from './seleccion-para-ti.service';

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
  private readonly seleccionParaTiService = inject(SeleccionParaTiService);
  private readonly destroyRef = inject(DestroyRef);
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

  private readonly forYouResult = signal<ForYouResult>({ status: 'loading' });
  private loadedForSubscriber = false;

  private readonly forYouPosts = computed<ForYouPost[]>(() => {
    const result = this.forYouResult();
    return result.status === 'loaded' ? result.posts : [];
  });

  /** True when the request failed, as opposed to returning no content. */
  readonly hasLoadError = computed(() => this.forYouResult().status === 'error');

  /** HTTP status of the failed request, or null while there is no failure. */
  readonly loadErrorStatus = computed(() => {
    const result = this.forYouResult();
    return result.status === 'error' ? result.httpStatus : null;
  });

  readonly posts = computed<ExplorarPostItem[]>(() =>
    this.forYouPosts().map((post) => this.mapToCardItem(post)),
  );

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
    // The request is subscribed inside the effect, and the HTTP interceptor
    // writes the role signal on subscribe: without allowSignalWrites Angular
    // aborts it with NG0600 and the request never leaves.
    effect(
      () => {
        if (!this.isSubscriber() || this.loadedForSubscriber) {
          return;
        }
        this.loadedForSubscriber = true;
        this.seleccionParaTiService
          .getForYou()
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe((result) => this.forYouResult.set(result));
      },
      { allowSignalWrites: true },
    );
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

  private mapToCardItem(post: ForYouPost): ExplorarPostItem {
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
      reason: post.reason ?? null,
    };
  }
}
