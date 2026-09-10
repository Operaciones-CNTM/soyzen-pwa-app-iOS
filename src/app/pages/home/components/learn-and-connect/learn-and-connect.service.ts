import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../../../environments/environment';
import { LearnConnectCategory } from './learn-connect-category.model';

interface PageCategoryListItem {
  id: number;
  name: string;
  slug: string;
  icon: string | null;
  show_to_user?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class LearnAndConnectService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;
  readonly urlMedia = environment.urlMedia;

  /**
   * Prefer `/page-category/home` (HU 134: ≥1 post publicado).
   * Fallback a `/page-category` mientras el endpoint home no esté desplegado.
   */
  getForHome(): Observable<LearnConnectCategory[]> {
    return this.http
      .get<LearnConnectCategory[]>(`${this.apiUrl}/page-category/home`)
      .pipe(
        map((data) => this.normalizeList(data)),
        catchError((err) => {
          console.warn(
            '[learn-and-connect] /page-category/home failed, falling back',
            err,
          );
          return this.http
            .get<PageCategoryListItem[]>(`${this.apiUrl}/page-category`)
            .pipe(
              map((data) =>
                this.normalizeList(
                  (Array.isArray(data) ? data : []).filter(
                    (item) => item.show_to_user !== false && !!item.name,
                  ),
                ),
              ),
              catchError((fallbackErr) => {
                console.error(
                  '[learn-and-connect] fallback /page-category failed',
                  fallbackErr,
                );
                return of([]);
              }),
            );
        }),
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

  private normalizeList(
    data: Array<Partial<LearnConnectCategory>> | null | undefined,
  ): LearnConnectCategory[] {
    if (!Array.isArray(data)) {
      return [];
    }
    return data
      .filter((item) => !!item?.id && !!item?.name && !!item?.slug)
      .map((item) => ({
        id: Number(item.id),
        name: String(item.name),
        slug: String(item.slug),
        icon: item.icon ?? null,
      }));
  }
}
