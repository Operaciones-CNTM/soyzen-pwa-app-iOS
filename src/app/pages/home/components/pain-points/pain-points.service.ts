import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../../environments/environment';
import { forkJoin, Observable, of } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { PainPoint, PainPointHomeSection } from './pain-point.model';
import { Post } from '@interfaces/post';

interface PainPointPostsResponse {
  painPoint: PainPoint;
  content: Post[];
  total: number;
  page: number;
  perPage: number;
}

const MIN_POSTS_PER_SECTION = 3;
const HOME_SUBSCRIBER_POSTS = 8;

@Injectable({
  providedIn: 'root',
})
export class PainPointsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;
  readonly urlMedia = environment.urlMedia;

  getForHome(): Observable<PainPoint[]> {
    return this.http.get<PainPoint[]>(`${this.apiUrl}/pain-points/home`);
  }

  /**
   * Home suscriptor: secciones con ≥3 posts.
   * 1) Intenta `home-subscriber` (API nueva).
   * 2) Fallback con endpoints ya en DEV: listado + posts por slug.
   */
  getForHomeSubscriber(): Observable<PainPointHomeSection[]> {
    return this.http
      .get<PainPointHomeSection[]>(`${this.apiUrl}/pain-points/home-subscriber`)
      .pipe(
        map((data) => (Array.isArray(data) ? data : [])),
        catchError(() => this.getForHomeSubscriberFallback()),
      );
  }

  getBySlug(slug: string): Observable<PainPoint> {
    return this.http.get<PainPoint>(`${this.apiUrl}/pain-points/slug/${slug}`);
  }

  getPostsBySlug(
    slug: string,
    page = 1,
    perPage = 24,
  ): Observable<PainPointPostsResponse> {
    return this.http.get<PainPointPostsResponse>(
      `${this.apiUrl}/pain-points/slug/${slug}/posts`,
      { params: { page: String(page), perPage: String(perPage) } },
    );
  }

  resolveIconUrl(icon: string | null | undefined): string | null {
    if (!icon) {
      return null;
    }
    if (icon.startsWith('http')) {
      return icon;
    }
    return `${this.urlMedia}${icon}`;
  }

  private getForHomeSubscriberFallback(): Observable<PainPointHomeSection[]> {
    return this.http.get<PainPoint[]>(`${this.apiUrl}/pain-points`).pipe(
      switchMap((all) => {
        const list = Array.isArray(all) ? all : [];
        if (!list.length) {
          return of([] as PainPointHomeSection[]);
        }
        return forkJoin(
          list.map((painPoint) =>
            this.getPostsBySlug(painPoint.slug, 1, HOME_SUBSCRIBER_POSTS).pipe(
              map(
                (res) =>
                  ({
                    ...painPoint,
                    posts: res?.content ?? [],
                  }) as PainPointHomeSection,
              ),
              catchError(() =>
                of({ ...painPoint, posts: [] } as PainPointHomeSection),
              ),
            ),
          ),
        );
      }),
      map((sections) =>
        sections.filter(
          (section) => (section.posts?.length ?? 0) >= MIN_POSTS_PER_SECTION,
        ),
      ),
      catchError((err) => {
        console.error('[pain-points] home-subscriber fallback failed', err);
        return of([]);
      }),
    );
  }
}
