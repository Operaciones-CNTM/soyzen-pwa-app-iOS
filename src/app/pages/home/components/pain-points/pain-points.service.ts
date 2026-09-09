import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../../environments/environment';
import { Observable } from 'rxjs';
import { PainPoint } from './pain-point.model';
import { Post } from '@interfaces/post';

interface PainPointPostsResponse {
  painPoint: PainPoint;
  content: Post[];
  total: number;
  page: number;
  perPage: number;
}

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
}
