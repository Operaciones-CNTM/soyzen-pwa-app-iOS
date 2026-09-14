import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { DailyRecommendation } from './daily-recommendation.model';

@Injectable({
  providedIn: 'root',
})
export class DailyRecommendationService {
  private readonly http = inject(HttpClient);

  getDailyRecommendation(): Observable<DailyRecommendation> {
    return this.http
      .get<DailyRecommendation>(`${environment.apiUrl}/daily-recommendation`)
      .pipe(
        map((response) => {
          const thumbnail = response?.postDetail?.thumbnail;
          if (!thumbnail) {
            return response;
          }
          if (thumbnail.startsWith('http')) {
            return response;
          }
          return {
            ...response,
            postDetail: {
              ...response.postDetail,
              thumbnail: `${environment.urlMedia}${thumbnail}`,
            },
          };
        }),
      );
  }
}
