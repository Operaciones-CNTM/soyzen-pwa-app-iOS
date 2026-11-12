import { CommonModule } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  ElementRef,
  HostListener,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterModule } from '@angular/router';
import { Roles } from '@shared/services/auth.service';
import { PostService } from '@shared/services/posts.service';
import {
  ExplorarPostItem,
} from '../../../explorar/services/explorar.service';
import { ExplorarCardComponent } from '../../../explorar/components/explorar-card/explorar-card.component';

const RECENT_RESOURCES_LIMIT = 3;

@Component({
  selector: 'app-digital-library',
  standalone: true,
  imports: [CommonModule, RouterModule, ExplorarCardComponent],
  templateUrl: './digital_library.component.html',
  styleUrls: ['./digital_library.component.scss', './digital_library-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class DigitalLibraryComponent implements OnInit {
  private readonly postService = inject(PostService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);

  private readonly mobileSwiperRef = viewChild<ElementRef<HTMLElement>>('mobileSwiper');
  private readonly desktopSwiperRef = viewChild<ElementRef<HTMLElement>>('desktopSwiper');

  readonly resources = signal<ExplorarPostItem[]>([]);
  readonly loading = signal(true);
  readonly isMobileLayout = signal(false);

  ngOnInit(): void {
    this.updateLayoutMode();
    this.postService
      .getRecentResources(RECENT_RESOURCES_LIMIT)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((posts) => {
        this.resources.set(posts.map((post) => this.mapToCardItem(post)));
        this.loading.set(false);
        afterNextRender(() => this.refreshSwipers(), { injector: this.injector });
      });
  }

  @HostListener('window:resize')
  onResize(): void {
    this.updateLayoutMode();
    afterNextRender(() => this.refreshSwipers(), { injector: this.injector });
  }

  openResource(post: ExplorarPostItem): void {
    if (!post?.slug) {
      return;
    }
    void this.router.navigateByUrl(`recursos/${post.slug}`);
  }

  trackById(_index: number, post: ExplorarPostItem): number {
    return post.id;
  }

  private updateLayoutMode(): void {
    this.isMobileLayout.set(window.innerWidth < 768);
  }

  private refreshSwipers(): void {
    for (const ref of [this.mobileSwiperRef(), this.desktopSwiperRef()]) {
      const swiperEl = ref?.nativeElement as HTMLElement & {
        swiper?: { update: () => void; updateSize: () => void };
      };
      if (!swiperEl?.swiper) {
        continue;
      }
      swiperEl.swiper.updateSize();
      swiperEl.swiper.update();
    }
  }

  private mapToCardItem(post: {
    id: number;
    title: string;
    slug: string;
    duration?: string;
    postDetail?: { thumbnail?: string };
    postType?: { name?: string };
    category?: { name?: string };
    subcategory?: { id?: number };
    resolvedLanguage?: string | null;
  }): ExplorarPostItem {
    return {
      id: post.id,
      title: post.title,
      slug: post.slug,
      duration: post.duration || null,
      thumbnail: post.postDetail?.thumbnail ?? null,
      postType: post.postType?.name ?? 'Resource',
      tier: Roles.GUEST,
      categoryName: post.category?.name,
      subcategoryId: post.subcategory?.id ?? null,
      resolvedLanguage: post.resolvedLanguage ?? null,
    };
  }
}
