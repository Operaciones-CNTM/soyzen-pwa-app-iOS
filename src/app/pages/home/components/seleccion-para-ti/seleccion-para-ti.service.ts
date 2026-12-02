import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, of } from 'rxjs';
import { EventCatcherService } from '@shared/services/event-catcher.service';
import { environment } from '../../../../../environments/environment';
import { ForYouPost } from './seleccion-para-ti.model';

const ANONYMOUS_ID_HEADER = 'x-anonymous-id';

/**
 * Contenidos de "Selección para ti": la API consulta la API de recomendación,
 * filtra por el país del usuario y completa con contenido aleatorio (5 a 10).
 */
@Injectable({ providedIn: 'root' })
export class SeleccionParaTiService {
  private readonly http = inject(HttpClient);
  private readonly eventCatcher = inject(EventCatcherService);

  getForYou(): Observable<ForYouPost[]> {
    return this.http
      .get<ForYouPost[]>(`${environment.apiUrl}/recommendations/for-you`, {
        headers: { [ANONYMOUS_ID_HEADER]: this.eventCatcher.getAnonymousId() },
      })
      .pipe(catchError(() => of([])));
  }
}
