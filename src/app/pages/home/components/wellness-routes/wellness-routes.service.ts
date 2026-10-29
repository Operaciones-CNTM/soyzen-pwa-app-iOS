import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { WellnessRoute } from './wellness-route.model';

@Injectable({
  providedIn: 'root',
})
export class WellnessRoutesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;
  private readonly urlMedia = environment.urlMedia;

  /** La API devuelve lista vacía si hay menos de 3 programas activos. */
  getForHome(): Observable<WellnessRoute[]> {
    return this.http.get<WellnessRoute[]>(`${this.apiUrl}/wellness-routes/home`);
  }

  resolveCoverUrl(cover: string | null | undefined): string | null {
    if (!cover) {
      return null;
    }
    return cover.startsWith('http') ? cover : `${this.urlMedia}${cover}`;
  }
}
