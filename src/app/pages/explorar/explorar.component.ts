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
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { Subject, combineLatest, debounceTime, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { RoleService } from '../../services/role.service';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { SubscriptionNavigationService } from '@shared/services/subscription-navigation.service';
import { NavigationService } from '@shared/services/navigation.service';
import { ModalService } from '@shared/services/modal.service';
import { AuthService, Roles } from '@shared/services/auth.service';
import { UtilsService } from '@shared/utils/utils.service';
import { CATEGORY_SEO } from '@shared/utils/category-seo';
import { LocalizedText, PageTitleService } from '@shared/services/page-title.service';
import { PostMediaType } from '@interfaces/post';
import {
  ExplorarCategory,
  ExplorarContentTypeFilter,
  ExplorarContentTypeOption,
  ExplorarDurationFilter,
  ExplorarDurationOption,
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
/** Parámetro de la URL con el término buscado (sobrevive al cambio de idioma). */
const SEARCH_QUERY_PARAM = 'q';
/** Evita ráfagas de page=2,3,4… que disparan Throttler 429 en móvil. */
const SEARCH_LOAD_COOLDOWN_MS = 1500;
const SEARCH_NEAR_BOTTOM_PX = 320;
const SEARCH_LEAVE_BOTTOM_PX = 600;

type TagCollectionKind = 'pain-point' | 'wellness-route';

interface TagCollectionRoute {
  kind: TagCollectionKind;
  slug: string;
}

/**
 * Param de ruta, clave del `history.state` con el nombre y título por defecto,
 * por tipo de colección. En pantalla el título por defecto va en español
 * (Weglot lo traduce); en la pestaña, en el idioma de la página.
 */
const TAG_COLLECTION_ROUTES: Record<
  TagCollectionKind,
  { param: string; stateKey: string; fallbackTitle: LocalizedText }
> = {
  'pain-point': {
    param: 'painPointSlug',
    stateKey: 'painPointName',
    fallbackTitle: { es: 'Punto de dolor', en: 'Pain point' },
  },
  'wellness-route': {
    param: 'wellnessRouteSlug',
    stateKey: 'wellnessRouteName',
    fallbackTitle: { es: 'Ruta de bienestar', en: 'Wellness route' },
  },
};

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
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly pageTitleService = inject(PageTitleService);
  private readonly categoriesSwiper = viewChild<ElementRef<HTMLElement>>(
    'categoriesSwiper',
  );
  private readonly topZone = viewChild<ElementRef<HTMLElement>>('topZone');
  private topZoneObserver?: ResizeObserver;
  /** Slug de categoría al entrar por `/home/section/:slug` o `?category=`. */
  private pendingCategorySlug: string | null = null;
  /** Evita repetir el lookup de una categoría que no está en los chips de Explorar. */
  private pendingLookupSlug: string | null = null;
  /** Colección por tags al entrar por `/home/pain-point/:slug` o `/home/wellness-route/:slug`. */
  private pendingTagCollection: TagCollectionRoute | null = null;
  private categoriesLoaded = false;
  readonly isTagCollectionMode = signal(false);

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
  /** Término leído de `?q=` al entrar, pendiente de aplicar. */
  private restoredSearchTerm = '';
  readonly searchHasMore = signal(false);
  readonly loadingMore = signal(false);
  /** Lock síncrono: el signal solo no alcanza ante muchos scroll events del mismo frame. */
  private searchLoadInFlight = false;
  private searchCooldownUntil = 0;
  /** Tras cargar una página, exige alejarse del fondo antes de pedir la siguiente. */
  private searchArmedForNextPage = true;
  readonly filtersOpen = signal<boolean>(false);
  /** Montaje del sheet (permite animar la salida antes de quitar del DOM). */
  readonly filtersSheetPresent = signal<boolean>(false);
  /** Clase CSS de sheet abierto (slide/fade). */
  readonly filtersSheetOpen = signal<boolean>(false);
  readonly selectedDurations = signal<ExplorarDurationFilter[]>([]);
  readonly selectedContentTypes = signal<ExplorarContentTypeFilter[]>([]);
  readonly selectedSubcategoryIds = signal<number[]>([]);
  /** Borrador del action sheet móvil (se aplica con Continuar). */
  readonly draftDurations = signal<ExplorarDurationFilter[]>([]);
  readonly draftContentTypes = signal<ExplorarContentTypeFilter[]>([]);
  readonly draftSubcategoryIds = signal<number[]>([]);
  private sheetCloseTimer: ReturnType<typeof setTimeout> | null = null;
  private static readonly SHEET_ANIMATION_MS = 420;

  /** Duración: 4 filtros de 5 min (min→min+10) + máximo de videos con +. */
  readonly durationOptions = computed(() =>
    this.explorarService.buildDurationOptions(this.rawPosts()),
  );
  /** Tipo: solo video/audio/blog presentes en la categoría. */
  readonly contentTypeOptions = computed(() =>
    this.explorarService.buildContentTypeOptions(this.rawPosts()),
  );
  /** Subcategorías con al menos un post en la vista actual. */
  readonly filterSubcategories = computed(() =>
    this.explorarService.buildSubcategoryOptions(
      this.rawPosts(),
      this.subcategories(),
    ),
  );

  private readonly searchInput$ = new Subject<string>();

  readonly posts = computed(() =>
    this.explorarService.filterPosts(this.rawPosts(), {
      subcategoryIds: this.selectedSubcategoryIds(),
      durations: this.selectedDurations(),
      contentTypes: this.selectedContentTypes(),
      durationOptions: this.durationOptions(),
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
    () =>
      !this.hasActiveSearch() &&
      this.selectedCategoryId() === null &&
      !this.isTagCollectionMode(),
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
  readonly showFilters = computed(
    () => this.selectedCategoryId() !== null || this.isTagCollectionMode(),
  );
  /** Botón/panel de filtros: solo con categoría activa (páginas de categoría o chip en Explorar). */
  readonly showFiltersUi = computed(() => this.showFilters());
  readonly hasActiveFilters = computed(
    () =>
      this.selectedDurations().length > 0 ||
      this.selectedContentTypes().length > 0 ||
      this.selectedSubcategoryIds().length > 0,
  );
  readonly hasActiveDraftFilters = computed(
    () =>
      this.draftDurations().length > 0 ||
      this.draftContentTypes().length > 0 ||
      this.draftSubcategoryIds().length > 0,
  );
  /** Continuar: solo con ≥1 opción marcada en el sheet (nunca por defecto). */
  readonly canApplyDraftFilters = computed(() => this.hasActiveDraftFilters());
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
    this.destroyRef.onDestroy(() => {
      this.explorarService.resetPageTitle();
      if (this.sheetCloseTimer) {
        clearTimeout(this.sheetCloseTimer);
      }
      this.setBodyScrollLocked(false);
    });
    this.detectDevice();
    this.restoredSearchTerm = this.readSearchQueryParam();
    this.setupCategoryRoute();
    this.setupTagCollectionRoute();
    this.loadCategories();
    if (
      !this.pendingCategorySlug &&
      !this.pendingTagCollection &&
      !this.restoredSearchTerm
    ) {
      this.loadEmptyStatePosts();
    }
    this.loadSuggestionPool();
    this.setupSearch();
    this.restoreSearch();
  }

  /**
   * La búsqueda vive en la URL (`?q=`): cambiar de idioma recarga la página y
   * así se repite en el nuevo idioma (la API filtra por idioma y país).
   */
  private readSearchQueryParam(): string {
    return this.route.snapshot.queryParamMap.get(SEARCH_QUERY_PARAM)?.trim() ?? '';
  }

  private restoreSearch(): void {
    const term = this.restoredSearchTerm;
    if (!term || this.pendingCategorySlug) return;
    this.searchText.set(term);
    this.runSearch(term);
    this.restoredSearchTerm = '';
  }

  private syncSearchQueryParam(term: string): void {
    if (term === this.readSearchQueryParam()) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { [SEARCH_QUERY_PARAM]: term || null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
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
      this.closeFiltersSheet();
      this.explorarService.resetPageTitle();
    } else {
      this.selectedCategoryId.set(categoryId);
      const category = this.categories().find((item) => item.id === categoryId);
      this.explorarService.setPageTitle(category?.name);
      this.clearPanelFilters();
      this.loadSubcategories(categoryId);
      this.closeFiltersSheet();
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
    // Desktop: panel siempre visible; solo móvil abre/cierra el sheet.
    if (!this.isMobile()) {
      return;
    }
    if (this.filtersOpen() || this.filtersSheetPresent()) {
      this.closeFiltersSheet();
    } else {
      this.openFiltersSheet();
    }
  }

  openFiltersSheet(): void {
    if (this.sheetCloseTimer) {
      clearTimeout(this.sheetCloseTimer);
      this.sheetCloseTimer = null;
    }
    // Sheet siempre en blanco: nada preseleccionado; Continuar apagado.
    this.resetDraftFilters();
    this.filtersOpen.set(true);
    this.filtersSheetPresent.set(true);
    this.setBodyScrollLocked(true);
    // Doble rAF: monta en estado cerrado y luego dispara la transición.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this.filtersSheetOpen.set(true);
        this.changeDetectorRef.markForCheck();
      });
    });
  }

  closeFiltersSheet(): void {
    this.filtersOpen.set(false);
    this.filtersSheetOpen.set(false);
    if (!this.isMobile() || !this.filtersSheetPresent()) {
      this.filtersSheetPresent.set(false);
      this.setBodyScrollLocked(false);
      return;
    }
    if (this.sheetCloseTimer) {
      clearTimeout(this.sheetCloseTimer);
    }
    this.sheetCloseTimer = setTimeout(() => {
      this.filtersSheetPresent.set(false);
      this.setBodyScrollLocked(false);
      this.sheetCloseTimer = null;
      this.changeDetectorRef.markForCheck();
    }, ExplorarComponent.SHEET_ANIMATION_MS);
  }

  clearDraftFilters(): void {
    this.resetDraftFilters();
    // Limpiar también quita filtros ya aplicados (Continuar no aplica “vacío”).
    this.selectedDurations.set([]);
    this.selectedContentTypes.set([]);
    this.selectedSubcategoryIds.set([]);
  }

  applyDraftFilters(): void {
    if (!this.canApplyDraftFilters()) {
      return;
    }
    this.selectedDurations.set([...this.draftDurations()]);
    this.selectedContentTypes.set([...this.draftContentTypes()]);
    this.selectedSubcategoryIds.set([...this.draftSubcategoryIds()]);
    this.closeFiltersSheet();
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

  toggleDraftDuration(id: ExplorarDurationFilter): void {
    this.draftDurations.update((current) => this.toggleInList(current, id));
  }

  toggleDraftContentType(id: ExplorarContentTypeFilter): void {
    this.draftContentTypes.update((current) => this.toggleInList(current, id));
  }

  toggleDraftSubcategory(id: number): void {
    this.draftSubcategoryIds.update((current) => this.toggleInList(current, id));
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

  isDraftDurationSelected(id: ExplorarDurationFilter): boolean {
    return this.draftDurations().includes(id);
  }

  isDraftContentTypeSelected(id: ExplorarContentTypeFilter): boolean {
    return this.draftContentTypes().includes(id);
  }

  isDraftSubcategorySelected(id: number): boolean {
    return this.draftSubcategoryIds().includes(id);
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

  trackByDurationId(_index: number, option: ExplorarDurationOption): string {
    return option.id;
  }

  trackByContentTypeId(_index: number, option: ExplorarContentTypeOption): string {
    return option.id;
  }

  private toggleInList<T>(list: T[], value: T): T[] {
    return list.includes(value)
      ? list.filter((item) => item !== value)
      : [...list, value];
  }

  private setRawPosts(posts: ExplorarPostItem[]): void {
    this.rawPosts.set(posts);
    this.pruneInvalidFilterSelections();
  }

  /** Quita selecciones que ya no existen en las opciones dinámicas. */
  private pruneInvalidFilterSelections(): void {
    const durationIds = new Set(this.durationOptions().map((option) => option.id));
    const contentTypeIds = new Set(
      this.contentTypeOptions().map((option) => option.id),
    );
    const subcategoryIds = new Set(
      this.filterSubcategories().map((option) => option.id),
    );
    this.selectedDurations.update((current) =>
      current.filter((id) => durationIds.has(id)),
    );
    this.selectedContentTypes.update((current) =>
      current.filter((id) => contentTypeIds.has(id)),
    );
    this.selectedSubcategoryIds.update((current) =>
      current.filter((id) => subcategoryIds.has(id)),
    );
    this.draftDurations.update((current) =>
      current.filter((id) => durationIds.has(id)),
    );
    this.draftContentTypes.update((current) =>
      current.filter((id) => contentTypeIds.has(id)),
    );
    this.draftSubcategoryIds.update((current) =>
      current.filter((id) => subcategoryIds.has(id)),
    );
  }

  private clearPanelFilters(): void {
    this.selectedDurations.set([]);
    this.selectedContentTypes.set([]);
    this.selectedSubcategoryIds.set([]);
    this.draftDurations.set([]);
    this.draftContentTypes.set([]);
    this.draftSubcategoryIds.set([]);
  }

  private resetDraftFilters(): void {
    this.draftDurations.set([]);
    this.draftContentTypes.set([]);
    this.draftSubcategoryIds.set([]);
  }

  private setBodyScrollLocked(locked: boolean): void {
    document.body.style.overflow = locked ? 'hidden' : '';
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
        this.categoriesLoaded = true;
        this.applyPendingCategory();
        this.scheduleCategoriesSwiperInit();
      });
  }

  /**
   * Entrada desde home: `/home/pain-point/:slug` o `/home/wellness-route/:slug`.
   * Misma UI de categoría, filtrando posts por los tags de la colección.
   * El título arriba (header + móvil) usa el nombre de la colección.
   */
  private setupTagCollectionRoute(): void {
    this.route.paramMap
      .pipe(
        map((paramMap) => this.readTagCollectionRoute(paramMap)),
        distinctUntilChanged(
          (previous, current) =>
            previous?.kind === current?.kind && previous?.slug === current?.slug,
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((collection) => {
        this.pendingTagCollection = collection;
        this.isTagCollectionMode.set(!!collection);
        if (!collection) {
          return;
        }
        const nameFromNav = this.readTagCollectionNameFromNavigation(collection.kind);
        if (nameFromNav) {
          this.explorarService.setPageTitle(nameFromNav);
          this.pageTitleService.setTitle(`${nameFromNav} | SoyZen`);
        }
        localStorage.setItem('goback', `home/${collection.kind}/${collection.slug}`);
        this.loadTagCollectionPosts(collection);
      });
  }

  private readTagCollectionRoute(paramMap: ParamMap): TagCollectionRoute | null {
    const kind = (Object.keys(TAG_COLLECTION_ROUTES) as TagCollectionKind[]).find(
      (key) => paramMap.get(TAG_COLLECTION_ROUTES[key].param)?.trim(),
    );
    if (!kind) {
      return null;
    }
    const slug = paramMap.get(TAG_COLLECTION_ROUTES[kind].param)!.trim().toLowerCase();
    return { kind, slug };
  }

  /** Nombre pasado desde home al hacer click en la card (evita flash "Explorar"). */
  private readTagCollectionNameFromNavigation(kind: TagCollectionKind): string | null {
    const stateKey = TAG_COLLECTION_ROUTES[kind].stateKey;
    const navState = this.router.getCurrentNavigation()?.extras?.state as
      | Record<string, string | undefined>
      | undefined;
    const historyState =
      typeof history !== 'undefined'
        ? (history.state as Record<string, string | undefined> | null)
        : null;
    const name = navState?.[stateKey] ?? historyState?.[stateKey];
    const normalized = name?.trim();
    return normalized || null;
  }

  private loadTagCollectionPosts({ kind, slug }: TagCollectionRoute): void {
    this.loading.set(true);
    this.selectedCategoryId.set(null);
    const posts$ =
      kind === 'wellness-route'
        ? this.explorarService.getPostsByWellnessRouteSlug(slug, FILTER_RESULTS_LIMIT)
        : this.explorarService.getPostsByPainPointSlug(slug, FILTER_RESULTS_LIMIT);
    posts$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(({ title, posts }) => {
        const name = title ?? this.readTagCollectionNameFromNavigation(kind);
        const { fallbackTitle } = TAG_COLLECTION_ROUTES[kind];
        this.explorarService.setPageTitle(name ?? fallbackTitle.es);
        this.pageTitleService.setTitle(
          name
            ? `${name} | SoyZen`
            : { es: `${fallbackTitle.es} | SoyZen`, en: `${fallbackTitle.en} | SoyZen` },
        );
        this.setRawPosts(posts);
        this.loading.set(false);
        this.changeDetectorRef.markForCheck();
      });
  }

  /**
   * Entrada desde menú/home: `/home/section/yoga` o `/explorar?category=yoga`.
   * Deja el chip de esa categoría marcado y carga sus posts.
   */
  private setupCategoryRoute(): void {
    combineLatest([this.route.paramMap, this.route.queryParamMap])
      .pipe(
        map(([paramMap, queryParamMap]) => {
          const fromPath = paramMap.get('slug')?.trim().toLowerCase();
          const fromQuery = queryParamMap.get('category')?.trim().toLowerCase();
          return fromPath || fromQuery || null;
        }),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((slug) => {
        if (slug !== this.pendingCategorySlug) {
          this.pendingLookupSlug = null;
        }
        this.pendingCategorySlug = slug;
        if (slug) {
          localStorage.setItem('goback', `home/section/${slug}`);
          this.applyCategorySeo(slug);
          this.applyCategoryNameFromNavigation();
        }
        this.applyPendingCategory();
      });
  }

  /** Nombre pasado al navegar (menú / home) para no mostrar "Explorar" mientras carga. */
  private applyCategoryNameFromNavigation(): void {
    const name = this.readCategoryNameFromNavigation();
    if (!name) {
      return;
    }
    this.explorarService.setPageTitle(name);
    if (!CATEGORY_SEO[this.pendingCategorySlug ?? '']) {
      this.pageTitleService.setTitle(`${name} | SoyZen`);
    }
  }

  private readCategoryNameFromNavigation(): string | null {
    const navState = this.router.getCurrentNavigation()?.extras?.state as
      | { categoryName?: string }
      | undefined;
    const historyState =
      typeof history !== 'undefined'
        ? (history.state as { categoryName?: string } | null)
        : null;
    const name = navState?.categoryName ?? historyState?.categoryName;
    const normalized = name?.trim();
    return normalized || null;
  }

  private applyPendingCategory(): void {
    const slug = this.pendingCategorySlug;
    if (!slug || !this.categoriesLoaded) {
      return;
    }
    const category = this.categories().find(
      (item) =>
        item.slug?.toLowerCase() === slug ||
        item.name?.toLowerCase() === slug,
    );
    if (category) {
      this.activateCategory(category);
      return;
    }
    this.resolveCategoryOutsideExplorar(slug);
  }

  /**
   * Menú y home enlazan categorías con `show_in_explorar = false`
   * (p. ej. "Volver a tu Centro"). No salen en los chips, pero la página
   * debe titularse con su nombre y listar sus posts.
   */
  private resolveCategoryOutsideExplorar(slug: string): void {
    if (this.pendingLookupSlug === slug) {
      return;
    }
    this.pendingLookupSlug = slug;
    this.explorarService
      .getCategoryBySlug(slug)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((category) => {
        if (this.pendingCategorySlug !== slug) {
          return;
        }
        if (!category) {
          if (this.selectedCategoryId() === null) {
            this.loadEmptyStatePosts();
          }
          return;
        }
        this.activateCategory(category);
      });
  }

  private activateCategory(category: ExplorarCategory): void {
    this.explorarService.setPageTitle(category.name);
    const slug = category.slug?.trim().toLowerCase();
    if (!slug || !CATEGORY_SEO[slug]) {
      this.pageTitleService.setTitle(`${category.name} | SoyZen`);
    }
    if (this.selectedCategoryId() === category.id) {
      return;
    }
    this.selectedCategoryId.set(category.id);
    this.clearPanelFilters();
    this.subcategories.set([]);
    this.closeFiltersSheet();
    this.loadSubcategories(category.id);
    this.scheduleCategoriesSwiperInit();
    // Entrada con `?q=` (p. ej. tras cambiar de idioma): se repite la búsqueda
    // dentro de la categoría en vez de borrarla.
    const restored = this.restoredSearchTerm;
    if (restored) {
      this.restoredSearchTerm = '';
      this.searchText.set(restored);
      this.runSearch(restored);
      return;
    }
    this.hasActiveSearch.set(false);
    this.searchText.set('');
    this.loadCategoryPosts(category.id);
  }

  private applyCategorySeo(slug: string): void {
    const seo = CATEGORY_SEO[slug];
    if (!seo) {
      return;
    }
    this.pageTitleService.setTitle(seo.title, seo.description);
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
        this.setRawPosts(posts);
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
        this.setRawPosts(posts);
        this.loading.set(false);
      });
  }

  private setupSearch(): void {
    this.searchInput$
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        tap((raw) => this.syncSearchQueryParam(raw.trim())),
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
        this.setRawPosts(posts);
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
        this.setRawPosts(posts);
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
          this.setRawPosts([...this.rawPosts(), ...appended]);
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
    if (this.isTagCollectionMode() && this.pendingTagCollection) {
      this.loadTagCollectionPosts(this.pendingTagCollection);
      return;
    }
    if (this.selectedCategoryId() !== null) {
      this.loadCategoryPosts(this.selectedCategoryId()!);
      return;
    }
    this.loadEmptyStatePosts();
  }
}
