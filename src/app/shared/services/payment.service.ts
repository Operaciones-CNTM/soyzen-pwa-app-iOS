import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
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
  created: number;
  updated: number;
}

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private http = inject(HttpClient);
  private urlApi = environment.apiUrl;

  constructor() {}

  getStripeProducts(): Observable<StripeProduct[]> {
    return this.http.get<StripeProduct[]>(`${this.urlApi}/payments/products-stripe`);
  }
} 