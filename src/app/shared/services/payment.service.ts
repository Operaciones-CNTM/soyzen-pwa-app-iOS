import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, Observable, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface StripeProduct {
  id: string;
  name: string;
  description: string;
  active: boolean;
  price: {
    id: string;
    amount: number;
    currency: string;
    recurring: {
      interval: string;
      interval_count: number;
    };
    type: string;
  };
  metadata?: {
    ahorro?: string;
    monto?: string;
    descripcion?: string;
  };
  created: number;
  updated: number;
}

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private http = inject(HttpClient);
  private urlApi = environment.apiUrl;
  private _stripeProducts = signal<StripeProduct[] | null>(null);

  get stripeProducts(): StripeProduct[] | null {
    return this._stripeProducts();
  }

  getStripeProducts(refreshInfo = false): Observable<StripeProduct[]> {
    if (refreshInfo && this.stripeProducts) {
      return of(this.stripeProducts);
    }

    return this.http.get<StripeProduct[]>(`${this.urlApi}/payments/products-stripe`).pipe(
      tap((stripeProducts: StripeProduct[]) => this._stripeProducts.set(stripeProducts)),
      catchError((error) => {
        console.error('Error al refrescar ubicación:', error);
        this._stripeProducts.set(null);
        return throwError(() => error);
      }),
    );
  }
} 