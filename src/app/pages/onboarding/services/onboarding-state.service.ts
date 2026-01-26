import { Injectable, signal } from '@angular/core';
import {
  OnboardingCompleteResponse,
  OnboardingProgress,
  OnboardingResponsesMap,
  OnboardingStartResponse,
  OnboardingStep,
  OnboardingStepsResponse,
  OnboardingOption,
  OnboardingStepResponse,
  OnboardingCurrentStepResponse,
  OnboardingNavigation,
} from '../models/onboarding-step.model';

@Injectable({
  providedIn: 'root',
})
export class OnboardingStateService {
  // Identificadores básicos
  readonly onboardingId = signal<number | null>(null);
  readonly uuidSession = signal<string | null>(null);
  readonly isAuthenticated = signal<boolean>(false);

  // Datos de pasos (modo lista completa, usado solo para /steps si se requiere)
  readonly steps = signal<OnboardingStep[]>([]);
  readonly totalStepsEstimated = signal<number>(0);
  readonly progress = signal<OnboardingProgress | null>(null);
  readonly optionsByStep = signal<Record<string, OnboardingOption[]>>({});
  readonly responses = signal<OnboardingResponsesMap>({});

  // Índice del step actual dentro de `steps` (legacy)
  readonly currentStepIndex = signal<number>(0);

  // Estado del paso actual (modo step-by-step)
  readonly currentStep = signal<OnboardingStep | null>(null);
  readonly currentOptions = signal<OnboardingOption[]>([]);
  readonly currentResponse = signal<OnboardingStepResponse | null>(null);
  readonly navigation = signal<OnboardingNavigation | null>(null);

  // Datos de resumen final (después de /complete)
  readonly completionSummary = signal<OnboardingCompleteResponse | null>(null);

  setStartResponse(start: OnboardingStartResponse): void {
    this.onboardingId.set(start.onboardingId);
    this.uuidSession.set(start.uuidSession);
    this.isAuthenticated.set(start.isAuthenticated);
    this.totalStepsEstimated.set(start.totalStepsEstimated ?? 0);
  }

  setStepsResponse(response: OnboardingStepsResponse): void {
    this.onboardingId.set(response.onboardingId);
    this.uuidSession.set(response.uuidSession);
    this.totalStepsEstimated.set(response.totalStepsEstimated);
    this.progress.set(response.progress);
    this.steps.set(response.steps ?? []);
    this.optionsByStep.set(response.optionsByStep ?? ({} as Record<string, OnboardingOption[]>));
    this.responses.set(response.responses ?? ({} as OnboardingResponsesMap));

    // Por ahora dejamos que la pantalla decida el índice actual en base a `responses`.
    // Más adelante se puede mover esa lógica aquí si es necesario.
  }

  setCurrentStepResponse(response: OnboardingCurrentStepResponse): void {
    this.onboardingId.set(response.onboardingId);
    this.uuidSession.set(response.uuidSession);
    this.totalStepsEstimated.set(response.totalStepsEstimated);
    this.progress.set(response.progress);
    this.currentStep.set(response.step);
    this.currentOptions.set(response.options ?? []);
    this.currentResponse.set(response.response ?? null);
    this.navigation.set(response.navigation ?? null);
  }

  setCurrentStepIndex(index: number): void {
    const steps = this.steps();
    if (index < 0 || index >= steps.length) return;
    this.currentStepIndex.set(index);
  }

  goToNextStep(): void {
    this.setCurrentStepIndex(this.currentStepIndex() + 1);
  }

  goToPreviousStep(): void {
    this.setCurrentStepIndex(this.currentStepIndex() - 1);
  }

  setCompletionSummary(summary: OnboardingCompleteResponse): void {
    this.completionSummary.set(summary);
  }
}