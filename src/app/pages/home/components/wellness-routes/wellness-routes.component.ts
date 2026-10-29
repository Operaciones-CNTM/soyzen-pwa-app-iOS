import { CommonModule } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  effect,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import type { Swiper } from 'swiper';
import type { SwiperOptions } from 'swiper/types';
import { WellnessRoute } from './wellness-route.model';
import { WellnessRoutesService } from './wellness-routes.service';

/** HU 141: la sección requiere mínimo 3 programas; con más de 3 hay flechas. */
const MIN_HOME_ROUTES = 3;
/** Figma 2540:3453 (desktop) gap 30 / 2556:5106 (móvil) gap 12 + px 20. */
const SWIPER_OPTIONS: SwiperOptions = {
  slidesPerView: 'auto',
  spaceBetween: 12,
  slidesOffsetBefore: 20,
  slidesOffsetAfter: 20,
  speed: 500,
  breakpoints: {
    768: { spaceBetween: 30, slidesOffsetBefore: 0, slidesOffsetAfter: 0 },
  },
};

type SwiperElement = HTMLElement & {
  swiper?: Swiper;
  initialize: () => void;
};

@Component({
  selector: 'app-wellness-routes',
  standalone: true,
  imports: [CommonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './wellness-routes.component.html',
  styleUrls: ['./wellness-routes.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WellnessRoutesComponent implements OnInit {
  private readonly wellnessRoutesService = inject(WellnessRoutesService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly swiperRef = viewChild<ElementRef<SwiperElement>>('swiper');

  readonly items = signal<WellnessRoute[]>([]);
  readonly isBeginning = signal(true);
  readonly isEnd = signal(false);
  readonly shouldShow = computed(() => this.items().length >= MIN_HOME_ROUTES);
  readonly hasArrows = computed(() => this.items().length > MIN_HOME_ROUTES);

  constructor() {
    // Swiper escribe signals en sus callbacks: inicializar fuera del effect.
    effect(() => {
      if (this.shouldShow()) {
        afterNextRender(() => this.initializeSwiper(), {
          injector: this.injector,
        });
      }
    });
  }

  ngOnInit(): void {
    this.wellnessRoutesService.getForHome().subscribe({
      next: (data) => this.items.set(Array.isArray(data) ? data : []),
      error: (err) => {
        console.error('[wellness-routes] home fetch failed', err);
        this.items.set([]);
      },
    });
  }

  resolveCover(cover: string): string | null {
    return this.wellnessRoutesService.resolveCoverUrl(cover);
  }

  slidePrev(): void {
    this.swiperRef()?.nativeElement.swiper?.slidePrev();
  }

  slideNext(): void {
    this.swiperRef()?.nativeElement.swiper?.slideNext();
  }

  openRoute(item: WellnessRoute): void {
    void this.router.navigate(['/home/wellness-route', item.slug], {
      state: { wellnessRouteName: item.title },
    });
  }

  private initializeSwiper(): void {
    const swiperEl = this.swiperRef()?.nativeElement;
    if (!swiperEl || swiperEl.swiper) {
      return;
    }
    const syncEdges = (swiper: Swiper): void => {
      this.isBeginning.set(swiper.isBeginning);
      this.isEnd.set(swiper.isEnd);
    };
    Object.assign(swiperEl, {
      ...SWIPER_OPTIONS,
      on: {
        afterInit: syncEdges,
        slideChange: syncEdges,
        reachBeginning: syncEdges,
        reachEnd: syncEdges,
        fromEdge: syncEdges,
        resize: syncEdges,
      },
    });
    swiperEl.initialize();
  }
}
