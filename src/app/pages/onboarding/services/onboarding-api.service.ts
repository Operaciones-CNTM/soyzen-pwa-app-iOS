import { Injectable } from "@angular/core";
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { Observable, tap } from "rxjs";
import { environment } from "../../../../environments/environment";
import {
  OnboardingCompleteResponse,
  OnboardingStartResponse,
  OnboardingStepsResponse,
  OnboardingCurrentStepResponse,
} from "../models/onboarding-step.model";

@Injectable({
  providedIn: "root",
})
export class OnboardingApiService {
  private readonly baseUrl = `${environment.apiUrl}/onboarding`;

  constructor(private readonly http: HttpClient) {}

  start(sessionId?: string | null): Observable<OnboardingStartResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set("X-Onboarding-Session", sessionId);
    }

    return this.http
      .post<OnboardingStartResponse>(`${this.baseUrl}/start`, {}, { headers })
      .pipe(
        tap((response) => {
          console.log("start JSON", JSON.stringify(response));
          console.log("start", response);
        })
      );
  }

  getSteps(
    onboardingId: number,
    sessionId?: string | null
  ): Observable<OnboardingStepsResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set("X-Onboarding-Session", sessionId);
    }

    return this.http
      .get<OnboardingStepsResponse>(`${this.baseUrl}/${onboardingId}/steps`, {
        headers,
      })
      .pipe(
        tap((response) => {
          console.log("getSteps JSON", JSON.stringify(response));
          console.log("getSteps", response);
        })
      );
  }

  getCurrentStep(
    onboardingId: number,
    sessionId?: string | null
  ): Observable<OnboardingCurrentStepResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set("X-Onboarding-Session", sessionId);
    }

    return this.http
      .get<OnboardingCurrentStepResponse>(
        `${this.baseUrl}/${onboardingId}/steps/current`,
        { headers }
      )
      .pipe(
        tap((response) => {
          console.log("getNextStep JSON", JSON.stringify(response));
          console.log("getNextStep", response);
        })
      );
  }

  getNextStep(
    onboardingId: number,
    stepId: number,
    sessionId?: string | null
  ): Observable<OnboardingCurrentStepResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set("X-Onboarding-Session", sessionId);
    }

    return this.http
      .get<OnboardingCurrentStepResponse>(
        `${this.baseUrl}/${onboardingId}/steps/${stepId}/next`,
        { headers }
      )
      .pipe(
        tap((response) => {
          console.log("getNextStep JSON", JSON.stringify(response));
          console.log("getNextStep", response);
        })
      );
  }

  getPreviousStep(
    onboardingId: number,
    stepId: number,
    sessionId?: string | null
  ): Observable<OnboardingCurrentStepResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set("X-Onboarding-Session", sessionId);
    }

    return this.http
      .get<OnboardingCurrentStepResponse>(
        `${this.baseUrl}/${onboardingId}/steps/${stepId}/previous`,
        { headers }
      )
      .pipe(
        tap((response) => {
          console.log("getPreviousStep JSON", JSON.stringify(response));
          console.log("getPreviousStep", response);
        })
      );
  }

  updateStep(
    onboardingId: number,
    stepId: number,
    payload: unknown,
    sessionId?: string | null
  ): Observable<OnboardingCurrentStepResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set("X-Onboarding-Session", sessionId);
    }

    return this.http
      .put<OnboardingCurrentStepResponse>(
        `${this.baseUrl}/${onboardingId}/steps/${stepId}`,
        payload,
        { headers }
      )
      .pipe(
        tap((response) => {
          console.log("updateStep JSON", JSON.stringify(response));
          console.log("updateStep", response);
        })
      );
  }

  complete(
    onboardingId: number,
    sessionId?: string | null
  ): Observable<OnboardingCompleteResponse> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set("X-Onboarding-Session", sessionId);
    }

    return this.http
      .post<OnboardingCompleteResponse>(
        `${this.baseUrl}/${onboardingId}/complete`,
        {},
        { headers }
      )
      .pipe(
        tap((response) => {
          console.log("complete JSON", JSON.stringify(response));
          console.log("complete", response);
        })
      );
  }

  markSubscriptionInterest(
    onboardingId: number,
    sessionId?: string | null
  ): Observable<{ onboardingId: number; subscriptionInterest: boolean }> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set("X-Onboarding-Session", sessionId);
    }

    return this.http
      .post<{
        onboardingId: number;
        subscriptionInterest: boolean;
      }>(
        `${this.baseUrl}/${onboardingId}/subscription-interest`,
        {},
        { headers }
      )
      .pipe(
        tap((response) => {
          console.log(
            "markSubscriptionInterest JSON",
            JSON.stringify(response)
          );
          console.log("markSubscriptionInterest", response);
        })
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
    sessionId?: string | null
  ): Observable<{ onboardingId: number; status: string }> {
    let headers = new HttpHeaders();
    if (sessionId) {
      headers = headers.set("X-Onboarding-Session", sessionId);
    }

    return this.http
      .put<{ onboardingId: number; status: string }>(
        `${this.baseUrl}/${onboardingId}/exit`,
        {},
        { headers }
      )
      .pipe(
        tap((response) => {
          console.log("exit JSON", JSON.stringify(response));
          console.log("exit", response);
        })
      );
  }
}
