import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class UrlParamManagerService {

  private readonly bpParam = signal<string | null>(null);

  get bp(): string | null {
    return this.bpParam();
  }

  set bp(value: string | null) {
    this.bpParam.set(value);
  }
}
