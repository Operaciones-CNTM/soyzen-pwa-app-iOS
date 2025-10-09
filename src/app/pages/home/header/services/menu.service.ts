import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../../environments/environment';
import { Menu } from '../dto/menu.dto';
import { catchError, Observable, of, shareReplay } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private readonly baseUrl = 'menu';
  private readonly urlApi = `${environment.apiUrl}/${this.baseUrl}`;
  private readonly httpClient = inject(HttpClient);
  private readonly router = inject(Router);

  private menu$: Observable<Menu[]> = this.httpClient.get<Menu[]>(`${this.urlApi}/active-with-content`).pipe(
    shareReplay(1),
    catchError((error) => {
      console.error('Error fetching menu data:', error);
      return of([]);
    })
  );

  readonly menu = toSignal(this.menu$, { initialValue: [] });

  /**
   * Fetches the menu data from the API.
   * @returns Observable<Menu[]>
   */
  getMenu(): Observable<Menu[]> {
    return this.menu$;
  }

  /**
   * Navigates to the category page.
   * @param slug Category slug
   * @returns void
   */
  goToCategory(slug: string): void {
    this.router.navigate(['/home/section', slug]);
  }
}
