import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import {
  OnboardingCompleteResponse,
  OnboardingStartResponse,
  OnboardingStepsResponse,
  OnboardingCurrentStepResponse,
} from '../models/onboarding-step.model';

@Injectable({
  providedIn: 'root',
})
export class OnboardingApiService {
  private readonly baseUrl = `${environment.apiUrl}/onboarding`;

  constructor(private readonly http: HttpClient) {}

  start(sessionId?: string | null): Observable<OnboardingStartResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set('X-Onboarding-Session', sessionId);
    }

    return this.http.post<OnboardingStartResponse>(
      `${this.baseUrl}/start`,
      {},
      { headers },
    );
  }

  getSteps(
    onboardingId: number,
    sessionId?: string | null,
  ): Observable<OnboardingStepsResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set('X-Onboarding-Session', sessionId);
    }

    return this.http.get<OnboardingStepsResponse>(
      `${this.baseUrl}/${onboardingId}/steps`,
      { headers },
    );
  }

  getCurrentStep(
    onboardingId: number,
    sessionId?: string | null,
  ): Observable<OnboardingCurrentStepResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set('X-Onboarding-Session', sessionId);
    }

    return this.http.get<OnboardingCurrentStepResponse>(
      `${this.baseUrl}/${onboardingId}/steps/current`,
      { headers },
    );
  }

  getNextStep(
    onboardingId: number,
    stepId: number,
    sessionId?: string | null,
  ): Observable<OnboardingCurrentStepResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set('X-Onboarding-Session', sessionId);
    }

    return this.http.get<OnboardingCurrentStepResponse>(
      `${this.baseUrl}/${onboardingId}/steps/${stepId}/next`,
      { headers },
    );
  }

  getPreviousStep(
    onboardingId: number,
    stepId: number,
    sessionId?: string | null,
  ): Observable<OnboardingCurrentStepResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set('X-Onboarding-Session', sessionId);
    }

    return this.http.get<OnboardingCurrentStepResponse>(
      `${this.baseUrl}/${onboardingId}/steps/${stepId}/previous`,
      { headers },
    );
  }

  updateStep(
    onboardingId: number,
    stepId: number,
    payload: unknown,
    sessionId?: string | null,
  ): Observable<OnboardingCurrentStepResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set('X-Onboarding-Session', sessionId);
    }

    return this.http.put<OnboardingCurrentStepResponse>(
      `${this.baseUrl}/${onboardingId}/steps/${stepId}`,
      payload,
      { headers },
    );
  }

  complete(
    onboardingId: number,
    sessionId?: string | null,
  ): Observable<OnboardingCompleteResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set('X-Onboarding-Session', sessionId);
    }

    return this.http.post<OnboardingCompleteResponse>(
      `${this.baseUrl}/${onboardingId}/complete`,
      {},
      { headers },
    );
  }

  markSubscriptionInterest(
    onboardingId: number,
    sessionId?: string | null,
  ): Observable<{ onboardingId: number; subscriptionInterest: boolean }> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set('X-Onboarding-Session', sessionId);
    }

    return this.http.post<{ onboardingId: number; subscriptionInterest: boolean }>(
      `${this.baseUrl}/${onboardingId}/subscription-interest`,
      {},
      { headers },
    );
  }

  /**
   * Marca el onboarding como abandonado.
   *
   * Endpoint planificado en onboarding-frontend-plan.md:
   * PUT /api/v1/onboarding/{onboardingId}/exit
   */
  exit(
    onboardingId: number,
    sessionId?: string | null,
  ): Observable<{ onboardingId: number; status: string }> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set('X-Onboarding-Session', sessionId);
    }

    return this.http.put<{ onboardingId: number; status: string }>(
      `${this.baseUrl}/${onboardingId}/exit`,
      {},
      { headers },
    );
  }
}
