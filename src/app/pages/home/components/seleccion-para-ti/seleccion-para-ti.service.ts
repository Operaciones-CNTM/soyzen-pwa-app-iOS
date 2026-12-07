import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { EventCatcherService } from '@shared/services/event-catcher.service';
import { environment } from '../../../../../environments/environment';
import { ForYouPost, ForYouResult } from './seleccion-para-ti.model';

const ANONYMOUS_ID_HEADER = 'x-anonymous-id';
const FOR_YOU_PATH = '/recommendations/for-you';

/**
 * Contenidos de "Selección para ti": la API consulta la API de recomendación,
 * filtra por el país del usuario y completa con contenido aleatorio (5 a 10).
 */
@Injectable({ providedIn: 'root' })
export class SeleccionParaTiService {
  private readonly http = inject(HttpClient);
  private readonly eventCatcher = inject(EventCatcherService);

  /**
   * Emits a `loaded` result with the cards, or an `error` result carrying the
   * HTTP status. A failure is logged so it is visible during manual testing.
   */
  getForYou(): Observable<ForYouResult> {
    return this.http
      .get<ForYouPost[]>(`${environment.apiUrl}${FOR_YOU_PATH}`, {
        headers: { [ANONYMOUS_ID_HEADER]: this.eventCatcher.getAnonymousId() },
      })
      .pipe(
        map(
          (posts): ForYouResult => ({
            status: 'loaded',
            posts: posts ?? [],
          }),
        ),
        catchError((error: HttpErrorResponse) => {
          const httpStatus = error?.status ?? 0;
          console.error(
            `[SeleccionParaTi] GET ${FOR_YOU_PATH} failed with HTTP status ${httpStatus}`,
            error,
          );
          return of<ForYouResult>({ status: 'error', httpStatus });
        }),
      );
  }
}
