import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService, Roles } from './auth.service';
import { LocationService } from './location.service';
import { SessionService } from './session.service';
import {
  IContentViewPayload,
  IContentViewRequest,
  IEvent,
  IEventContext,
  IOnboardingEventPayload,
  IOnboardingEventRequest,
  IProductSubscriptionIntentPayload,
  IProductSubscriptionIntentRequest,
  PlatformEnum,
  UserTier,
} from '../interfaces/event-catcher.interface';

@Injectable({ providedIn: 'root' })
export class EventCatcherService {
  private readonly ipCatchUrl = 'https://api.ipify.org?format=json';
  private readonly apiUrl = environment.apiUrl;

  private readonly http = inject(HttpClient);
  private readonly httpBackend = inject(HttpBackend);
  private readonly httpNoInterceptor = new HttpClient(this.httpBackend);
  private readonly locationService = inject(LocationService);
  private readonly sessionService = inject(SessionService);
  private readonly authService = inject(AuthService);

  private readonly _publicIpAddress = signal<string | null>(null);
  public publicIpAddress = this._publicIpAddress.asReadonly();

  constructor() {
    this.fetchIpAddress();
  }

  private fetchIpAddress(): void {
    this.getIpAddress().subscribe({
      next: (ip) => this._publicIpAddress.set(ip),
      error: () => this._publicIpAddress.set(null),
    });
  }

  private getIpAddress(): Observable<string> {
    return this.httpNoInterceptor
      .get<{ ip: string }>(this.ipCatchUrl)
      .pipe(map((r) => r.ip));
  }

  public trackContentView(request: IContentViewRequest): void {
    const payload: IContentViewPayload = {
      consolidated_user_id: this.resolveConsolidatedUserId(),
      user_tier: this.resolveTier(),
      content_id: request.content_id,
      content_type: request.content_type,
      content_category: request.content_category,
      content_subcategory: request.content_subcategory,
      content_title: request.content_title,
    };
    const event = this.buildBaseEvent('content_view', 'Content View Event', payload);
    this.emitEvent(event);
  }

  public trackProductSubscriptionIntent(request: IProductSubscriptionIntentRequest): void {
    const payload: IProductSubscriptionIntentPayload = {
      user_id: this.resolveConsolidatedUserId(),
      target_product_id: request.target_product_id,
      target_plan: request.target_plan,
      page_referrer: request.page_referrer,
    };
    const event = this.buildBaseEvent('product_subscription_intent', 'Product Subscription Intent', payload);
    this.emitEvent(event);
  }

  public trackOnboarding(request: IOnboardingEventRequest): void {
    const payload: IOnboardingEventPayload = {
      consolidated_user_id: this.resolveConsolidatedUserId(),
      user_tier: this.resolveTier(),
      questionnaire_id: request.questionnaire_id,
      duration_seconds: request.duration_seconds,
      answers: request.answers,
    };
    const event = this.buildBaseEvent('onboarding', 'Onboarding Event', payload);
    this.emitEvent(event);
  }

  private resolveConsolidatedUserId(): string {
    const user = this.authService.userData?.();
    // Stripe-sourced users use email as id; SatPush/SMS/Stores use phone.
    const source = user?.subscription_source;
    if (source === 'stripe' && user?.email) return user.email;
    if (user?.phone) return user.phone;
    if (user?.email) return user.email;
    if (user?.id != null) return String(user.id);
    return localStorage.getItem('phone') || localStorage.getItem('email') || 'invitado';
  }

  private resolveTier(): UserTier {
    const role = (localStorage.getItem('role') || '').toLowerCase();
    switch (role) {
      case Roles.GUEST:
        return 'invitado';
      case Roles.REGISTER:
        return 'registrado';
      case Roles.SUBSCRIBE:
        return 'suscrito';
      default:
        return 'unknown';
    }
  }

  private buildBaseEvent(eventType: string, eventName: string, specificContext: any): IEvent {
    const user = this.authService.userData?.();
    const userEmail = user?.email ?? localStorage.getItem('email') ?? null;
    const phoneNumber = user?.phone ?? localStorage.getItem('phone') ?? null;
    const sessionId = this.sessionService.sessionId() || 'unknown';
    const country = this.locationService.countryName || 'No Location';

    const baseContext: IEventContext = {
      browser: this.getBrowserName(),
      platform: this.getPlatform(),
      os: this.getOS(),
      screen_resolution: `${window.innerWidth}x${window.innerHeight}`,
      location: country,
      ip_address_hashed: this.publicIpAddress() ?? 'pending',
      ...specificContext,
    };

    const sourceUrl =
      window.location.hostname === 'localhost'
        ? window.location.href.replace('localhost', 'localhost.com')
        : window.location.href;

    return {
      event_type: eventType,
      event_name: eventName,
      timestamp: new Date().toISOString(),
      source: sourceUrl,
      session_id: sessionId,
      user_email: userEmail,
      phone_number: phoneNumber,
      anonymous_id: this.getAnonymousId(),
      context: baseContext,
    };
  }

  private emitEvent(event: IEvent): void {
    this.http.post(`${this.apiUrl}/third-party-events`, event).subscribe({
      error: (err) => console.error('Error enviando evento:', err),
    });
  }

  /** Id del dispositivo que acompaña a los eventos (también lo usan las recomendaciones). */
  public getAnonymousId(): string {
    let id = localStorage.getItem('event_anonymous_id');
    if (!id) {
      id = this.generateUuid();
      localStorage.setItem('event_anonymous_id', id);
    }
    return id;
  }

  private generateUuid(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  // Improved over vida-fit: uses userAgentData when available
  private getBrowserName(): string {
    const ua = window.navigator.userAgent.toLowerCase();
    if (ua.includes('edg/')) return 'Edge';
    if (ua.includes('opr/') || ua.includes('opera')) return 'Opera';
    if (ua.includes('chrome') && !ua.includes('edg/')) return 'Chrome';
    if (ua.includes('trident')) return 'IE';
    if (ua.includes('firefox')) return 'Firefox';
    if (ua.includes('safari')) return 'Safari';
    return 'Other';
  }

  private getOS(): string {
    const ua = window.navigator.userAgent;
    if (/Android/i.test(ua)) return 'Android';
    if (/iPhone|iPad|iPod|like Mac/i.test(ua)) return 'iOS';
    if (/Win/i.test(ua)) return 'Windows';
    if (/Mac/i.test(ua)) return 'MacOS';
    if (/Linux/i.test(ua)) return 'Linux';
    if (/X11/i.test(ua)) return 'UNIX';
    return 'Unknown OS';
  }

  private getPlatform(): PlatformEnum {
    const ua = window.navigator.userAgent.toLowerCase();
    if (/ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk/i.test(ua)) {
      return PlatformEnum.TABLET;
    }
    if (/android|webos|iphone|ipod|blackberry|iemobile|opera mini/i.test(ua)) {
      return PlatformEnum.MOBILE;
    }
    if (/smart-tv|smarttv|googletv|appletv|hbbtv|pov_tv|netcast.tv/i.test(ua)) {
      return PlatformEnum.TV;
    }
    if (/xbox|playstation|nintendo/i.test(ua)) {
      return PlatformEnum.CONSOLE;
    }
    return PlatformEnum.DESKTOP;
  }
}
