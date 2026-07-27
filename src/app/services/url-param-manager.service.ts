import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class UrlParamManagerService {
  private readonly bpParam = signal<string | null>(null);
  private readonly paywallShown = signal(false);
  private readonly skipBpLandingParam = signal(false);

  get bp(): string | null {
    const value = this.bpParam();
    return value?.trim().toUpperCase() || null;
  }

  set bp(value: string | null) {
    this.bpParam.set(value?.trim().toUpperCase() || null);
  }

  get skipBpLanding(): boolean {
    return this.skipBpLandingParam();
  }

  set skipBpLanding(value: boolean) {
    this.skipBpLandingParam.set(value);
  }

  wasPaywallShown(): boolean {
    return this.paywallShown();
  }

  markPaywallShown(): void {
    this.paywallShown.set(true);
  }
}
