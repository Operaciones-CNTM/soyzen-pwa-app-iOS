import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { map, Observable, of, shareReplay } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Post, PostMediaType } from '@interfaces/post';

export interface ExplorarCategory {
  id: number;
  name: string;
  slug: string;
  icon: string | null;
  color: string | null;
  show_to_user: boolean;
}

export interface ExplorarSubcategory {
  id: number;
  name: string;
  slug: string;
}

export interface ExplorarPostItem {
  id: number;
  title: string;
  slug: string;
  duration: string | null;
  thumbnail: string | null;
  postType: PostMediaType | string;
  tier: string;
  categoryName?: string;
  subcategoryId?: number | null;
  /** Epoch ms para ordenar por más reciente. */
  createdAtMs?: number | null;
  resolvedLanguage?: string | null;
  /** Motivo de la recomendación (solo "Selección para ti"). */
  reason?: string | null;
}

/** Id dinámico: "0-5" | "5-10" | "15+" etc. */
export type ExplorarDurationFilter = string;
export type ExplorarContentTypeFilter = 'video' | 'audio' | 'blog';

export interface ExplorarDurationOption {
  id: ExplorarDurationFilter;
  label: string;
  /** Inclusivo. */
  minMinutes: number;
  /** Exclusivo; null = sin techo (opción N+). */
  maxMinutes: number | null;
}

export interface ExplorarContentTypeOption {
  id: ExplorarContentTypeFilter;
  label: string;
}

const DEFAULT_PAGE_TITLE = 'Explorar';
/** Título visible en chrome Explorar (móvil + header): máx. 20 caracteres. */
const PAGE_TITLE_MAX_LENGTH = 20;
const DURATION_BUCKET_MINUTES = 5;
const MAX_DURATION_OPTIONS = 4;

const CONTENT_TYPE_LABELS: Record<ExplorarContentTypeFilter, string> = {
  video: 'Video',
  audio: 'Audio',
  blog: 'Blog',
};

interface PostsPageResponse {
  content: Post[];
  total: number;
  page: number;
  perPage: number;
}

interface SearchPostResponse {
  id: number;
  title: string;
  slug: string;
  thumbnail: string;
  tier: string;
  posttype: PostMediaType | string;
  category?: string;
  duration?: string;
  resolvedLanguage?: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class ExplorarService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;
  readonly urlMedia = environment.urlMedia;
  /** Catálogo completo (incluye categorías fuera del filtro de Explorar). */
  private categoryCatalog$: Observable<ExplorarCategory[]> | null = null;

  /**
   * Título del chrome Explorar (header desktop + título móvil).
   * Categoría / punto de dolor / ruta de bienestar → su nombre (máx. 20 chars);
   * sin filtro → "Explorar".
   */
  private readonly _pageTitle = signal(DEFAULT_PAGE_TITLE);
  readonly pageTitle = this._pageTitle.asReadonly();

  setPageTitle(title: string | null | undefined): void {
    const normalized = title?.trim();
    if (!normalized) {
      this._pageTitle.set(DEFAULT_PAGE_TITLE);
      return;
    }
    if (normalized.length <= PAGE_TITLE_MAX_LENGTH) {
      this._pageTitle.set(normalized);
      return;
    }
    this._pageTitle.set(
      `${normalized.substring(0, PAGE_TITLE_MAX_LENGTH - 3)}...`,
    );
  }

  resetPageTitle(): void {
    this._pageTitle.set(DEFAULT_PAGE_TITLE);
  }

  /**
   * Chrome Explorar (header/layout/footer): `/explorar`, categorías
   * (`/home/section/:slug`), puntos de dolor (`/home/pain-point/:slug`)
   * y rutas de bienestar (`/home/wellness-route/:slug`).
   */
  isExplorarChromeUrl(url: string): boolean {
    const path = (url ?? "").split("?")[0];
    return (
      path === "/explorar" ||
      path.startsWith("/explorar/") ||
      path.includes("/home/section/") ||
      path.includes("/home/pain-point/") ||
      path.includes("/home/wellness-route/")
    );
  }

  getCategories(): Observable<ExplorarCategory[]> {
    return this.http.get<ExplorarCategory[]>(`${this.apiUrl}/page-category`).pipe(
      map((categories) =>
        (categories ?? []).filter((category) => category.show_to_user !== false),
      ),
      catchError((error) => {
        console.error('Error loading explorar categories:', error);
        return of([]);
      }),
    );
  }

  /**
   * Categoría por slug aunque no esté en el filtro de Explorar
   * (`show_in_explorar = false`). El menú y home sí pueden enlazarla.
   */
  getCategoryBySlug(slug: string): Observable<ExplorarCategory | null> {
    const normalized = slug.trim().toLowerCase();
    if (!normalized) {
      return of(null);
    }
    return this.getCategoryCatalog().pipe(
      map(
        (categories) =>
          categories.find(
            (category) =>
              category.slug?.toLowerCase() === normalized ||
              category.name?.toLowerCase() === normalized,
          ) ?? null,
      ),
    );
  }

  private getCategoryCatalog(): Observable<ExplorarCategory[]> {
    if (!this.categoryCatalog$) {
      this.categoryCatalog$ = this.http
        .get<
          Array<{
            id: number;
            name: string;
            slug: string;
            show_to_user?: boolean;
          }>
        >(`${this.apiUrl}/categories`)
        .pipe(
          map((items) =>
            (items ?? [])
              .filter((item) => item.show_to_user !== false)
              .map((item) => ({
                id: item.id,
                name: item.name,
                slug: item.slug,
                icon: null,
                color: null,
                show_to_user: true,
              })),
          ),
          catchError((error) => {
            console.error('Error loading category catalog:', error);
            return of([]);
          }),
          shareReplay(1),
        );
    }
    return this.categoryCatalog$;
  }

  getSubcategories(categoryId: number): Observable<ExplorarSubcategory[]> {
    return this.http
      .get<Array<{ id: number; name: string; slug: string; show_to_user?: boolean }>>(
        `${this.apiUrl}/subcategories/category/${categoryId}`,
      )
      .pipe(
        map((items) =>
          (items ?? [])
            .filter((item) => item.show_to_user !== false)
            .map((item) => ({
              id: item.id,
              name: item.name,
              slug: item.slug,
            })),
        ),
        catchError((error) => {
          console.error('Error loading explorar subcategories:', error);
          return of([]);
        }),
      );
  }

  getRecentPosts(perPage: number): Observable<ExplorarPostItem[]> {
    /**
     * Empty state (criterio): 8 móvil / 9 web.
     * Pedimos un poco de más por el filtro de tipos (video/audio/blog),
     * pero no 36: en QA el listado rompe a partir del ~19º post.
     */
    const fetchSize = Math.min(Math.max(perPage * 2, 12), 18);
    return this.http
      .get<PostsPageResponse>(
        `${this.apiUrl}/posts?page=1&perPage=${fetchSize}&order=created_at&postStatus=Published`,
      )
      .pipe(
        map((response) =>
          this.sortByMostRecent(
            (response?.content ?? [])
              .filter((post) => this.isExplorablePostType(post.postType?.name))
              .map((post) => this.mapPost(post)),
          ).slice(0, perPage),
        ),
        catchError((error) => {
          console.error('Error loading recent posts:', error);
          return of([]);
        }),
      );
  }

  getPostsByCategory(categoryId: number, perPage: number): Observable<ExplorarPostItem[]> {
    return this.http
      .get<PostsPageResponse>(
        `${this.apiUrl}/posts/category/${categoryId}?page=1&perPage=${perPage}`,
      )
      .pipe(
        map((response) =>
          this.sortByMostRecent(
            (response?.content ?? [])
              .filter((post) => this.isExplorablePostType(post.postType?.name))
              .map((post) => this.mapPost(post)),
          ),
        ),
        catchError((error) => {
          console.error('Error loading posts by category:', error);
          return of([]);
        }),
      );
  }

  /** `title` es null si la petición falla (el componente decide el respaldo). */
  getPostsByPainPointSlug(
    slug: string,
    perPage = 1000,
  ): Observable<{ title: string | null; posts: ExplorarPostItem[] }> {
    return this.http
      .get<{
        painPoint: { name: string };
        content: Post[];
      }>(`${this.apiUrl}/pain-points/slug/${slug}/posts`, {
        params: { page: '1', perPage: String(perPage) },
      })
      .pipe(
        map((response) => ({
          title: response?.painPoint?.name ?? null,
          posts: this.mapExplorablePosts(response?.content),
        })),
        catchError((error) => {
          console.error('Error loading pain point posts:', error);
          return of({ title: null, posts: [] });
        }),
      );
  }

  /** `title` es null si la petición falla (el componente decide el respaldo). */
  getPostsByWellnessRouteSlug(
    slug: string,
    perPage = 1000,
  ): Observable<{ title: string | null; posts: ExplorarPostItem[] }> {
    return this.http
      .get<{
        wellnessRoute: { title: string };
        content: Post[];
      }>(`${this.apiUrl}/wellness-routes/slug/${slug}/posts`, {
        params: { page: '1', perPage: String(perPage) },
      })
      .pipe(
        map((response) => ({
          title: response?.wellnessRoute?.title ?? null,
          posts: this.mapExplorablePosts(response?.content),
        })),
        catchError((error) => {
          console.error('Error loading wellness route posts:', error);
          return of({ title: null, posts: [] });
        }),
      );
  }

  private mapExplorablePosts(posts: Post[] | null | undefined): ExplorarPostItem[] {
    return this.sortByMostRecent(
      (posts ?? [])
        .filter((post) => this.isExplorablePostType(post.postType?.name))
        .map((post) => this.mapPost(post)),
    );
  }

  searchPosts(
    search: string,
    categoryId: number | null = null,
    page = 1,
    perPage = 24,
  ): Observable<ExplorarPostItem[]> {
    const categoryQuery = categoryId ? `&category=${categoryId}` : '';
    return this.http
      .get<SearchPostResponse[]>(
        `${this.apiUrl}/posts/all/search?search=${encodeURIComponent(search)}&page=${page}&perPage=${perPage}${categoryQuery}`,
      )
      .pipe(
        map((response) =>
          (response ?? [])
            .filter((item) => this.isExplorablePostType(item.posttype))
            .map((item) => this.mapSearchPost(item)),
        ),
        catchError((error) => {
          console.error('Error searching posts:', error);
          return of([]);
        }),
      );
  }

  getMediaUrl(path: string | null | undefined): string {
    if (!path) {
      return '/assets/images/bg_yoga.webp';
    }
    if (path.startsWith('http')) {
      return path;
    }
    // Encode por segmento: soporta acentos en keys (Astrología.png, etc.)
    const normalized = path.replace(/^\/+/, '');
    const encoded = normalized
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/');
    return `${this.urlMedia}${encoded}`;
  }

  /**
   * Siempre 4 filtros de duración en saltos de 5 min, anclados a los videos:
   * - 1.ª a 3.ª: desde el bucket mínimo (`min`, `min+5`, `min+10`).
   * - 4.ª: bucket máximo de los videos con `+` (p. ej. `50+ min`).
   */
  buildDurationOptions(posts: ExplorarPostItem[]): ExplorarDurationOption[] {
    const starts = new Set<number>();
    for (const post of posts) {
      const minutes = this.parseDurationMinutes(post.duration);
      if (minutes == null || minutes < 0) {
        continue;
      }
      starts.add(Math.floor(minutes / DURATION_BUCKET_MINUTES) * DURATION_BUCKET_MINUTES);
    }
    const sorted = Array.from(starts).sort((a, b) => a - b);
    if (sorted.length === 0) {
      return [];
    }
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    if (min === max) {
      return [this.toDurationPlusOption(max)];
    }
    const headStarts = Array.from(
      { length: MAX_DURATION_OPTIONS - 1 },
      (_, index) => min + index * DURATION_BUCKET_MINUTES,
    );
    return [
      ...headStarts.map((start) => this.toDurationRangeOption(start)),
      this.toDurationPlusOption(max),
    ];
  }

  /** Tipos de contenido presentes en los posts (video/audio/blog). */
  buildContentTypeOptions(posts: ExplorarPostItem[]): ExplorarContentTypeOption[] {
    const present = new Set<ExplorarContentTypeFilter>();
    for (const post of posts) {
      const type = String(post.postType || '').toLowerCase() as ExplorarContentTypeFilter;
      if (type === 'video' || type === 'audio' || type === 'blog') {
        present.add(type);
      }
    }
    return (['video', 'audio', 'blog'] as ExplorarContentTypeFilter[])
      .filter((id) => present.has(id))
      .map((id) => ({ id, label: CONTENT_TYPE_LABELS[id] }));
  }

  /** Subcategorías con al menos un post asociado. */
  buildSubcategoryOptions(
    posts: ExplorarPostItem[],
    catalog: ExplorarSubcategory[],
  ): ExplorarSubcategory[] {
    const idsWithContent = new Set<number>();
    for (const post of posts) {
      if (post.subcategoryId != null) {
        idsWithContent.add(post.subcategoryId);
      }
    }
    return catalog.filter((item) => idsWithContent.has(item.id));
  }

  /** Filtra posts en cliente según duración / tipo / subcategoría. */
  filterPosts(
    posts: ExplorarPostItem[],
    options: {
      subcategoryIds: number[];
      durations: ExplorarDurationFilter[];
      contentTypes: ExplorarContentTypeFilter[];
      durationOptions?: ExplorarDurationOption[];
    },
  ): ExplorarPostItem[] {
    const durationMap = new Map(
      (options.durationOptions ?? []).map((option) => [option.id, option]),
    );
    return posts.filter((post) => {
      if (
        options.subcategoryIds.length > 0 &&
        (post.subcategoryId == null ||
          !options.subcategoryIds.includes(post.subcategoryId))
      ) {
        return false;
      }
      if (
        options.contentTypes.length > 0 &&
        !options.contentTypes.includes(
          String(post.postType).toLowerCase() as ExplorarContentTypeFilter,
        )
      ) {
        return false;
      }
      if (options.durations.length > 0) {
        const minutes = this.parseDurationMinutes(post.duration);
        if (minutes == null) {
          return false;
        }
        const matchesDuration = options.durations.some((bucketId) => {
          const option = durationMap.get(bucketId);
          if (option) {
            return this.matchesDurationOption(minutes, option);
          }
          return this.matchesDurationBucketId(minutes, bucketId);
        });
        if (!matchesDuration) {
          return false;
        }
      }
      return true;
    });
  }

  parseDurationMinutes(duration: string | null | undefined): number | null {
    if (!duration) {
      return null;
    }
    const trimmed = duration.trim().toLowerCase();
    const secMatch = trimmed.match(/^([\d.]+)\s*s(?:ec)?$/);
    if (secMatch) {
      return Number(secMatch[1]) / 60;
    }
    const minMatch = trimmed.match(/^([\d.]+)\s*m(?:in)?$/);
    if (minMatch) {
      return Number(minMatch[1]);
    }
    const hms = trimmed.match(/^(\d+):(\d+)(?::(\d+))?$/);
    if (hms) {
      const hours = hms[3] != null ? Number(hms[1]) : 0;
      const minutes = hms[3] != null ? Number(hms[2]) : Number(hms[1]);
      const seconds = hms[3] != null ? Number(hms[3]) : Number(hms[2]);
      return hours * 60 + minutes + seconds / 60;
    }
    const numeric = Number(trimmed);
    return Number.isFinite(numeric) ? numeric : null;
  }

  private toDurationRangeOption(start: number): ExplorarDurationOption {
    return {
      id: `${start}-${start + DURATION_BUCKET_MINUTES}`,
      label: `${start}-${start + DURATION_BUCKET_MINUTES} min`,
      minMinutes: start,
      maxMinutes: start + DURATION_BUCKET_MINUTES,
    };
  }

  private toDurationPlusOption(fromMinutes: number): ExplorarDurationOption {
    return {
      id: `${fromMinutes}+`,
      label: `${fromMinutes}+ min`,
      minMinutes: fromMinutes,
      maxMinutes: null,
    };
  }

  private matchesDurationOption(
    minutes: number,
    option: ExplorarDurationOption,
  ): boolean {
    if (minutes < option.minMinutes) {
      return false;
    }
    if (option.maxMinutes == null) {
      return true;
    }
    return minutes < option.maxMinutes;
  }

  /** Fallback si el id no está en el mapa de opciones actuales. */
  private matchesDurationBucketId(minutes: number, bucketId: string): boolean {
    const plus = bucketId.match(/^(\d+)\+$/);
    if (plus) {
      return minutes >= Number(plus[1]);
    }
    const range = bucketId.match(/^(\d+)-(\d+)$/);
    if (range) {
      const min = Number(range[1]);
      const max = Number(range[2]);
      return minutes >= min && minutes < max;
    }
    return false;
  }

  private sortByMostRecent(posts: ExplorarPostItem[]): ExplorarPostItem[] {
    return [...posts].sort((a, b) => {
      const aTime = a.createdAtMs ?? a.id;
      const bTime = b.createdAtMs ?? b.id;
      return bTime - aTime;
    });
  }

  private parseCreatedAtMs(value: unknown): number | null {
    if (value == null) {
      return null;
    }
    const ms = new Date(value as string | number | Date).getTime();
    return Number.isFinite(ms) ? ms : null;
  }

  private isExplorablePostType(type: string | PostMediaType | undefined | null): boolean {
    const normalized = String(type || '').toLowerCase();
    return (
      normalized === PostMediaType.video ||
      normalized === PostMediaType.audio ||
      normalized === PostMediaType.blog
    );
  }

  private mapPost(post: Post): ExplorarPostItem {
    return {
      id: post.id,
      title: post.title,
      slug: post.slug,
      duration: post.duration || null,
      thumbnail: post.postDetail?.thumbnail ?? null,
      postType: post.postType?.name ?? PostMediaType.blog,
      tier: typeof post.tier === 'string' ? post.tier : (post.tier?.name ?? 'guest'),
      categoryName: post.category?.name,
      subcategoryId: post.subcategory?.id ?? null,
      createdAtMs: this.parseCreatedAtMs(post.created_at),
      resolvedLanguage: post.resolvedLanguage ?? null,
    };
  }

  private mapSearchPost(item: SearchPostResponse): ExplorarPostItem {
    return {
      id: item.id,
      title: item.title,
      slug: item.slug,
      duration: item.duration || null,
      thumbnail: item.thumbnail ?? null,
      postType: item.posttype ?? PostMediaType.blog,
      tier: item.tier ?? 'guest',
      categoryName: item.category,
      subcategoryId: null,
      createdAtMs: null,
      resolvedLanguage: item.resolvedLanguage ?? null,
    };
  }
}
