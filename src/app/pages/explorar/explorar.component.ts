import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  afterNextRender,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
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
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { RoleService } from '../../services/role.service';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { SubscriptionNavigationService } from '@shared/services/subscription-navigation.service';
import { NavigationService } from '@shared/services/navigation.service';
import { ModalService } from '@shared/services/modal.service';
import { AuthService, Roles } from '@shared/services/auth.service';
import { UtilsService } from '@shared/utils/utils.service';
import { PostMediaType } from '@interfaces/post';
import {
  ExplorarCategory,
  ExplorarContentTypeFilter,
  ExplorarDurationFilter,
  ExplorarPostItem,
  ExplorarService,
  ExplorarSubcategory,
} from './services/explorar.service';
import { ExplorarCardComponent } from './components/explorar-card/explorar-card.component';
import { HeadbandComponent } from '../home/header/components/headband/headband.component';

const EMPTY_WEB_LIMIT = 9;
const EMPTY_MOBILE_LIMIT = 8;
const FILTER_RESULTS_LIMIT = 1000;
/** Página de búsqueda: cumple “sin límite” con scroll infinito, sin pedir 1000 de golpe. */
const SEARCH_PAGE_SIZE = 24;
/** Evita ráfagas de page=2,3,4… que disparan Throttler 429 en móvil. */
const SEARCH_LOAD_COOLDOWN_MS = 1500;
const SEARCH_NEAR_BOTTOM_PX = 320;
const SEARCH_LEAVE_BOTTOM_PX = 600;

const DURATION_OPTIONS: Array<{ id: ExplorarDurationFilter; label: string }> = [
  { id: '3-5', label: '3–5 min' },
  { id: '5-8', label: '5–8 min' },
  { id: '10-15', label: '10–15 min' },
  { id: '15+', label: '15+ min' },
];

const CONTENT_TYPE_OPTIONS: Array<{ id: ExplorarContentTypeFilter; label: string }> = [
  { id: 'video', label: 'Video' },
  { id: 'audio', label: 'Audio' },
  { id: 'blog', label: 'Blog' },
];

@Component({
  selector: 'app-explorar',
  standalone: true,
  imports: [CommonModule, FormsModule, ExplorarCardComponent, HeadbandComponent],
  templateUrl: './explorar.component.html',
  styleUrls: ['./explorar.component.scss', './explorar-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export default class ExplorarComponent implements OnInit, AfterViewInit {
  private readonly explorarService = inject(ExplorarService);
  private readonly roleService = inject(RoleService);
  private readonly tryAndBuyService = inject(TryAndBuyService);
  private readonly subscriptionNavigationService = inject(
    SubscriptionNavigationService,
  );
  private readonly navigationService = inject(NavigationService);
  private readonly modalService = inject(ModalService);
  private readonly authService = inject(AuthService);
  private readonly utilsService = inject(UtilsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly changeDetectorRef = inject(ChangeDetectorRef);
  private readonly categoriesSwiper = viewChild<ElementRef<HTMLElement>>(
    'categoriesSwiper',
  );
  private readonly topZone = viewChild<ElementRef<HTMLElement>>('topZone');
  private topZoneObserver?: ResizeObserver;

  readonly tryAndBuy = toSignal(this.tryAndBuyService.tryAndBuy$);
  readonly isMobile = signal<boolean>(false);
  readonly loading = signal<boolean>(true);
  readonly categories = signal<ExplorarCategory[]>([]);
  readonly subcategories = signal<ExplorarSubcategory[]>([]);
  /** Posts crudos de la vista actual (sin filtros del panel). */
  private readonly rawPosts = signal<ExplorarPostItem[]>([]);
  /** Pool de sugerencias (recientes) para empty / sin resultados de búsqueda. */
  private readonly suggestionPool = signal<ExplorarPostItem[]>([]);
  readonly selectedCategoryId = signal<number | null>(null);
  readonly searchText = signal<string>('');
  readonly hasActiveSearch = signal<boolean>(false);
  /** Paginación de búsqueda (scroll infinito). */
  private readonly searchPage = signal(1);
  readonly searchHasMore = signal(false);
  readonly loadingMore = signal(false);
  /** Lock síncrono: el signal solo no alcanza ante muchos scroll events del mismo frame. */
  private searchLoadInFlight = false;
  private searchCooldownUntil = 0;
  /** Tras cargar una página, exige alejarse del fondo antes de pedir la siguiente. */
  private searchArmedForNextPage = true;
  readonly filtersOpen = signal<boolean>(false);
  readonly selectedDurations = signal<ExplorarDurationFilter[]>([]);
  readonly selectedContentTypes = signal<ExplorarContentTypeFilter[]>([]);
  readonly selectedSubcategoryIds = signal<number[]>([]);

  readonly durationOptions = DURATION_OPTIONS;
  readonly contentTypeOptions = CONTENT_TYPE_OPTIONS;

  private readonly searchInput$ = new Subject<string>();

  readonly posts = computed(() =>
    this.explorarService.filterPosts(this.rawPosts(), {
      subcategoryIds: this.selectedSubcategoryIds(),
      durations: this.selectedDurations(),
      contentTypes: this.selectedContentTypes(),
    }),
  );

  readonly isSubscriber = computed(
    () => this.roleService.roleSignal() === Roles.SUBSCRIBE,
  );
  /** Banner “Únete…”: oculto para suscritos (desktop y móvil). */
  readonly showSubscriptionBanner = computed(
    () => this.roleService.roleSignal() !== Roles.SUBSCRIBE,
  );
  /** Móvil: cintillo dentro de la página (header global oculto). */
  readonly showHeadband = computed(
    () => this.roleService.roleSignal() !== Roles.SUBSCRIBE,
  );
  readonly isEmptyState = computed(
    () => !this.hasActiveSearch() && this.selectedCategoryId() === null,
  );
  /**
   * Título del chrome: categoría seleccionada o "Explorar".
   * Fuente única en ExplorarService (móvil + header desktop).
   */
  readonly pageTitle = this.explorarService.pageTitle;

  /**
   * Sin resultados de búsqueda/categoría/filtros.
   * Mensaje Figma + sugerencias (móvil 999:1281 / desktop 999:1280).
   */
  readonly showNoResults = computed(
    () => !this.loading() && this.posts().length === 0,
  );
  readonly suggestedPosts = computed(() => {
    if (this.loading() || this.posts().length > 0) {
      return [];
    }
    // Landing: el pool y los posts son los mismos — no duplicar.
    if (this.isEmptyState()) {
      return [];
    }
    return this.suggestionPool().slice(0, this.emptyLimit());
  });
  readonly suggestedLayout = computed<'grid' | 'list'>(() =>
    this.isMobile() ? 'list' : 'grid',
  );
  readonly showFilters = computed(() => this.selectedCategoryId() !== null);
  /**
   * Entregable actual: el botón/panel de filtros no va (ni desktop ni móvil).
   * Se deja el computed en false para reactivarlo cuando el diseño lo pida.
   */
  readonly showFiltersUi = computed(() => false);
  readonly hasActiveFilters = computed(
    () =>
      this.selectedDurations().length > 0 ||
      this.selectedContentTypes().length > 0 ||
      this.selectedSubcategoryIds().length > 0,
  );
  readonly resultsLayout = computed<'grid' | 'list'>(() => {
    if (this.isMobile() && (this.hasActiveSearch() || this.suggestedPosts().length > 0)) {
      return 'list';
    }
    return 'grid';
  });
  readonly ctaLabel = computed(() => {
    if (this.tryAndBuy()?.active) {
      return 'Prueba gratis';
    }
    return 'Suscríbete ahora';
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.explorarService.resetPageTitle());
    this.detectDevice();
    this.loadCategories();
    this.loadEmptyStatePosts();
    this.loadSuggestionPool();
    this.setupSearch();
  }

  ngAfterViewInit(): void {
    this.scheduleCategoriesSwiperInit();
    this.observeTopZoneHeight();
  }

  /**
   * La zona superior es `position: fixed` en móvil (Figma 758:4190 "no scrolll"),
   * así que sale del flujo: hay que reservar su alto real para que las cards
   * no queden ocultas debajo. Se mide en vivo porque cambia con el cintillo,
   * el safe-area y el alto de los chips.
   */
  private observeTopZoneHeight(): void {
    const element = this.topZone()?.nativeElement;
    if (!element || typeof ResizeObserver === 'undefined') {
      return;
    }
    this.topZoneObserver = new ResizeObserver(() => {
      this.hostRef.nativeElement.style.setProperty(
        '--explorar-top-zone-height',
        `${element.offsetHeight}px`,
      );
    });
    this.topZoneObserver.observe(element);
    this.destroyRef.onDestroy(() => this.topZoneObserver?.disconnect());
  }

  @HostListener('window:resize')
  onResize(): void {
    const wasMobile = this.isMobile();
    this.detectDevice();
    if (wasMobile !== this.isMobile()) {
      if (this.isEmptyState()) {
        this.loadEmptyStatePosts();
      }
      // Forzar el @if (isMobile) a pintar el swiper-container ya,
      // si no el viewChild sigue vacío hasta un reload.
      this.changeDetectorRef.detectChanges();
      this.initCategoriesSwiper();
      this.scheduleCategoriesSwiperInit();
      return;
    }
    if (this.isMobile()) {
      this.initCategoriesSwiper();
    }
  }

  /**
   * Scroll infinito en resultados de búsqueda.
   * En móvil `scroll` dispara docenas de veces: cooldown + “armar” de nuevo
   * al alejarse del fondo evita cascada page=2,3,4… y el 429 del throttler.
   */
  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (
      !this.hasActiveSearch() ||
      !this.searchHasMore() ||
      this.loading() ||
      this.loadingMore() ||
      this.searchLoadInFlight
    ) {
      return;
    }
    if (Date.now() < this.searchCooldownUntil) {
      return;
    }
    const doc = document.documentElement;
    const remaining = doc.scrollHeight - (window.scrollY + window.innerHeight);
    if (remaining > SEARCH_LEAVE_BOTTOM_PX) {
      this.searchArmedForNextPage = true;
      return;
    }
    if (!this.searchArmedForNextPage || remaining > SEARCH_NEAR_BOTTOM_PX) {
      return;
    }
    this.loadMoreSearchResults();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.filtersOpen()) {
      return;
    }
    const target = event.target as Node | null;
    if (!target) {
      return;
    }
    const host = this.hostRef.nativeElement;
    const filtersBtn = host.querySelector('.explorar__filters');
    const filterPanel = host.querySelector('.explorar__filter-panel');
    const clickedInside =
      (filtersBtn && filtersBtn.contains(target)) ||
      (filterPanel && filterPanel.contains(target));
    if (!clickedInside) {
      this.filtersOpen.set(false);
    }
  }

  onSearchInput(value: string): void {
    this.searchText.set(value);
    this.searchInput$.next(value);
  }

  clearSearch(): void {
    this.searchText.set('');
    this.hasActiveSearch.set(false);
    this.searchInput$.next('');
    this.reloadCurrentView();
  }

  toggleCategory(categoryId: number): void {
    if (this.selectedCategoryId() === categoryId) {
      this.selectedCategoryId.set(null);
      this.clearPanelFilters();
      this.subcategories.set([]);
      this.filtersOpen.set(false);
      this.explorarService.resetPageTitle();
    } else {
      this.selectedCategoryId.set(categoryId);
      const category = this.categories().find((item) => item.id === categoryId);
      this.explorarService.setPageTitle(category?.name);
      this.clearPanelFilters();
      this.loadSubcategories(categoryId);
      this.filtersOpen.set(false);
    }

    if (this.hasActiveSearch() && this.searchText().trim()) {
      this.runSearch(this.searchText().trim());
      return;
    }

    this.hasActiveSearch.set(false);
    if (this.selectedCategoryId() === null) {
      this.loadEmptyStatePosts();
      return;
    }

    this.loadCategoryPosts(this.selectedCategoryId()!);
  }

  toggleFiltersPanel(): void {
    this.filtersOpen.update((open) => !open);
  }

  toggleDuration(id: ExplorarDurationFilter): void {
    this.selectedDurations.update((current) => this.toggleInList(current, id));
  }

  toggleContentType(id: ExplorarContentTypeFilter): void {
    this.selectedContentTypes.update((current) => this.toggleInList(current, id));
  }

  toggleSubcategory(id: number): void {
    this.selectedSubcategoryIds.update((current) => this.toggleInList(current, id));
  }

  isDurationSelected(id: ExplorarDurationFilter): boolean {
    return this.selectedDurations().includes(id);
  }

  isContentTypeSelected(id: ExplorarContentTypeFilter): boolean {
    return this.selectedContentTypes().includes(id);
  }

  isSubcategorySelected(id: number): boolean {
    return this.selectedSubcategoryIds().includes(id);
  }

  openPost(post: ExplorarPostItem): void {
    const mockPost = {
      tier: { name: post.tier } as any,
    } as any;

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

  goToPaywall(): void {
    this.subscriptionNavigationService.navigateToSubscription();
  }

  getCategoryIconUrl(icon: string | null): string {
    return this.explorarService.getMediaUrl(icon);
  }

  trackByPostId(_index: number, post: ExplorarPostItem): number {
    return post.id;
  }

  trackByCategoryId(_index: number, category: ExplorarCategory): number {
    return category.id;
  }

  trackBySubcategoryId(_index: number, subcategory: ExplorarSubcategory): number {
    return subcategory.id;
  }

  private toggleInList<T>(list: T[], value: T): T[] {
    return list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value];
  }

  private clearPanelFilters(): void {
    this.selectedDurations.set([]);
    this.selectedContentTypes.set([]);
    this.selectedSubcategoryIds.set([]);
  }

  private detectDevice(): void {
    const [isMobile, isTablet] = this.utilsService.detectDevice();
    // Ancho CSS: fiable en DevTools / ventanas estrechas (sin depender del UA)
    this.isMobile.set(isMobile || isTablet || window.innerWidth <= 768);
  }

  private emptyLimit(): number {
    return this.isMobile() ? EMPTY_MOBILE_LIMIT : EMPTY_WEB_LIMIT;
  }

  private loadCategories(): void {
    this.explorarService
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((categories) => {
        this.categories.set(categories);
        this.scheduleCategoriesSwiperInit();
      });
  }

  /**
   * Espera a que Angular pinte `@if (isMobile())` + los slides del `@for`
   * antes de llamar a `initialize()` / `update()` del web component.
   * Sin esto, al pasar a móvil en DevTools (o al cargar categorías) el
   * viewChild aún no existe y el carrusel no aparece hasta recargar.
   */
  private scheduleCategoriesSwiperInit(): void {
    afterNextRender(
      () => {
        this.initCategoriesSwiper();
      },
      { injector: this.injector },
    );
    // Fallback: en DevTools responsive el timing del CD a veces se atrasa.
    setTimeout(() => this.initCategoriesSwiper(), 0);
  }

  /**
   * Swiper de categorías (mismo patrón que home móvil / chip-slider).
   * slides-per-view=auto + freeMode = slide horizontal sin romper el layout.
   * Offsets = inset del buscador: al inicio alinea el 1.er chip; al final
   * (scroll al otro lado) alinea el último; peek en el borde opuesto.
   */
  private initCategoriesSwiper(): void {
    if (!this.isMobile() || this.categories().length === 0) {
      return;
    }
    const swiperRef = this.categoriesSwiper();
    const swiperEl = (swiperRef?.nativeElement ?? swiperRef) as
      | (HTMLElement & {
          initialize?: () => void;
          swiper?: {
            update: () => void;
            params: {
              slidesOffsetBefore?: number;
              slidesOffsetAfter?: number;
            };
          };
        })
      | undefined
      | null;
    if (!swiperEl || typeof (swiperEl as HTMLElement).tagName !== 'string') {
      return;
    }
    const inset = this.getCategoriesSearchInset();
    if (swiperEl.swiper) {
      swiperEl.swiper.params.slidesOffsetBefore = inset;
      swiperEl.swiper.params.slidesOffsetAfter = inset;
      swiperEl.swiper.update();
      return;
    }
    Object.assign(swiperEl, {
      slidesPerView: 'auto',
      spaceBetween: 15,
      freeMode: true,
      resistanceRatio: 0.65,
      slidesOffsetBefore: inset,
      slidesOffsetAfter: inset,
      injectStyles: [
        `.swiper-wrapper { display: flex; align-items: stretch; }`,
        `.swiper-slide { width: auto; height: auto; }`,
      ],
    });
    swiperEl.initialize?.();
  }

  /** Mismo inset horizontal que el buscador móvil (gutter 16 / max 361). */
  private getCategoriesSearchInset(): number {
    const gutter = 16;
    const contentMax = 361;
    return Math.max(gutter, (window.innerWidth - contentMax) / 2);
  }

  private loadSubcategories(categoryId: number): void {
    this.explorarService
      .getSubcategories(categoryId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((subcategories) => this.subcategories.set(subcategories));
  }

  private loadEmptyStatePosts(): void {
    this.loading.set(true);
    this.explorarService
      .getRecentPosts(this.emptyLimit())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((posts) => {
        this.rawPosts.set(posts);
        if (posts.length > 0 && this.suggestionPool().length === 0) {
          this.suggestionPool.set(posts);
        }
        this.loading.set(false);
      });
  }

  /** Recientes para el empty de búsqueda (Figma SIN RESULTADOS). */
  private loadSuggestionPool(): void {
    this.explorarService
      .getRecentPosts(EMPTY_MOBILE_LIMIT)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((posts) => {
        if (posts.length > 0) {
          this.suggestionPool.set(posts);
        }
      });
  }

  private loadCategoryPosts(categoryId: number): void {
    this.loading.set(true);
    this.explorarService
      .getPostsByCategory(categoryId, FILTER_RESULTS_LIMIT)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((posts) => {
        this.rawPosts.set(posts);
        this.loading.set(false);
      });
  }

  private setupSearch(): void {
    this.searchInput$
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        switchMap((raw) => {
          const term = raw.trim();
          if (!term) {
            this.hasActiveSearch.set(false);
            this.resetSearchPagination();
            this.reloadCurrentView();
            return of(null);
          }
          this.hasActiveSearch.set(true);
          this.loading.set(true);
          this.searchPage.set(1);
          this.searchHasMore.set(false);
          this.searchArmedForNextPage = true;
          this.searchLoadInFlight = false;
          return this.explorarService.searchPosts(
            term,
            this.selectedCategoryId(),
            1,
            SEARCH_PAGE_SIZE,
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((posts) => {
        if (posts === null) {
          return;
        }
        this.rawPosts.set(posts);
        this.searchHasMore.set(posts.length >= SEARCH_PAGE_SIZE);
        this.loading.set(false);
      });
  }

  private runSearch(term: string): void {
    this.loading.set(true);
    this.hasActiveSearch.set(true);
    this.searchPage.set(1);
    this.searchHasMore.set(false);
    this.searchArmedForNextPage = true;
    this.searchLoadInFlight = false;
    this.explorarService
      .searchPosts(term, this.selectedCategoryId(), 1, SEARCH_PAGE_SIZE)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((posts) => {
        this.rawPosts.set(posts);
        this.searchHasMore.set(posts.length >= SEARCH_PAGE_SIZE);
        this.loading.set(false);
      });
  }

  private loadMoreSearchResults(): void {
    const term = this.searchText().trim();
    if (
      !term ||
      this.searchLoadInFlight ||
      this.loadingMore() ||
      !this.searchHasMore()
    ) {
      return;
    }
    const nextPage = this.searchPage() + 1;
    this.searchLoadInFlight = true;
    this.searchArmedForNextPage = false;
    this.searchCooldownUntil = Date.now() + SEARCH_LOAD_COOLDOWN_MS;
    this.loadingMore.set(true);
    this.explorarService
      .searchPosts(term, this.selectedCategoryId(), nextPage, SEARCH_PAGE_SIZE)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (posts) => {
          const existingIds = new Set(this.rawPosts().map((post) => post.id));
          const appended = posts.filter((post) => !existingIds.has(post.id));
          this.rawPosts.update((current) => [...current, ...appended]);
          this.searchPage.set(nextPage);
          // Si el API falló (catch → []) o vino corto, no hay más páginas.
          this.searchHasMore.set(posts.length >= SEARCH_PAGE_SIZE);
        },
        error: () => {
          // Ante 429 u otro error: cortar paginación para no reintentar en loop.
          this.searchHasMore.set(false);
          this.finishSearchLoad();
        },
        complete: () => {
          this.finishSearchLoad();
        },
      });
  }

  private finishSearchLoad(): void {
    this.searchLoadInFlight = false;
    this.loadingMore.set(false);
    this.searchCooldownUntil = Date.now() + SEARCH_LOAD_COOLDOWN_MS;
  }

  private resetSearchPagination(): void {
    this.searchPage.set(1);
    this.searchHasMore.set(false);
    this.loadingMore.set(false);
    this.searchLoadInFlight = false;
    this.searchCooldownUntil = 0;
    this.searchArmedForNextPage = true;
  }

  private reloadCurrentView(): void {
    this.resetSearchPagination();
    if (this.selectedCategoryId() !== null) {
      this.loadCategoryPosts(this.selectedCategoryId()!);
      return;
    }
    this.loadEmptyStatePosts();
  }
}
