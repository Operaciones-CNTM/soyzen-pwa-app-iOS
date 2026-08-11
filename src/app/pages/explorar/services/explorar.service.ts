import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { map, Observable, of } from 'rxjs';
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
}

export type ExplorarDurationFilter = '3-5' | '5-8' | '10-15' | '15+';
export type ExplorarContentTypeFilter = 'video' | 'audio' | 'blog';

const DEFAULT_PAGE_TITLE = 'Explorar';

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
}

@Injectable({
  providedIn: 'root',
})
export class ExplorarService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;
  readonly urlMedia = environment.urlMedia;

  /**
   * Título del chrome Explorar (header desktop + título móvil).
   * Categoría seleccionada → su nombre; sin filtro → "Explorar".
   */
  private readonly _pageTitle = signal(DEFAULT_PAGE_TITLE);
  readonly pageTitle = this._pageTitle.asReadonly();

  setPageTitle(title: string | null | undefined): void {
    const normalized = title?.trim();
    this._pageTitle.set(normalized || DEFAULT_PAGE_TITLE);
  }

  resetPageTitle(): void {
    this._pageTitle.set(DEFAULT_PAGE_TITLE);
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
          (response?.content ?? [])
            .filter((post) => this.isExplorablePostType(post.postType?.name))
            .slice(0, perPage)
            .map((post) => this.mapPost(post)),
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
          (response?.content ?? [])
            .filter((post) => this.isExplorablePostType(post.postType?.name))
            .map((post) => this.mapPost(post)),
        ),
        catchError((error) => {
          console.error('Error loading posts by category:', error);
          return of([]);
        }),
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

  /** Filtra posts en cliente según duración / tipo / subcategoría. */
  filterPosts(
    posts: ExplorarPostItem[],
    options: {
      subcategoryIds: number[];
      durations: ExplorarDurationFilter[];
      contentTypes: ExplorarContentTypeFilter[];
    },
  ): ExplorarPostItem[] {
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
        const matchesDuration = options.durations.some((bucket) =>
          this.matchesDurationBucket(minutes, bucket),
        );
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
    const minMatch = trimmed.match(/^([\d.]+)\s*m/);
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

  private matchesDurationBucket(
    minutes: number,
    bucket: ExplorarDurationFilter,
  ): boolean {
    switch (bucket) {
      case '3-5':
        return minutes >= 3 && minutes < 5;
      case '5-8':
        return minutes >= 5 && minutes < 10;
      case '10-15':
        return minutes >= 10 && minutes <= 15;
      case '15+':
        return minutes > 15;
      default:
        return false;
    }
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
    };
  }
}
