import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of, shareReplay, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BpResolveResponse } from '../interfaces/bp.interface';
import { normalizeBpCode } from '../../services/url-param-manager.service';

@Injectable({ providedIn: 'root' })
export class BpService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;
  private readonly mediaUrl = environment.urlMedia;

  readonly resolved = signal<BpResolveResponse | null>(null);

  resolve(code: string): Observable<BpResolveResponse> {
    const normalized = normalizeBpCode(code);
    if (!normalized) {
      return of({ exists: false });
    }
    return this.http
      .get<BpResolveResponse>(`${this.apiUrl}/bps/${normalized}`)
      .pipe(
        catchError(() => of({ exists: false })),
        tap((res) => this.resolved.set(res)),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
  }

  isEligible(bp: BpResolveResponse | null): boolean {
    if (!bp?.exists || !bp.hasLanding || !bp.landing) {
      return false;
    }
    if (!bp.landing.active || bp.active === false) {
      return false;
    }
    const now = Date.now();
    if (bp.landing.validFrom && now < new Date(bp.landing.validFrom).getTime()) {
      return false;
    }
    if (bp.landing.validTo && now > new Date(bp.landing.validTo).getTime()) {
      return false;
    }
    return true;
  }

  assetUrl(path?: string | null): string {
    if (!path) {
      return '/assets/images/paywall-bp-default.webp';
    }
    if (/^https?:\/\//i.test(path)) {
      return path;
    }
    const base = this.mediaUrl.endsWith('/')
      ? this.mediaUrl.slice(0, -1)
      : this.mediaUrl;
    return `${base}/${path.replace(/^\//, '')}`;
  }
}
