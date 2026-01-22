import { Injectable, signal } from '@angular/core';
import {
  OnboardingCompleteResponse,
  OnboardingProgress,
  OnboardingResponsesMap,
  OnboardingStartResponse,
  OnboardingStep,
  OnboardingStepsResponse,
  OnboardingOption,
} from '../models/onboarding-step.model';

@Injectable({
  providedIn: 'root',
})
export class OnboardingStateService {
  // Identificadores básicos
  readonly onboardingId = signal<number | null>(null);
  readonly uuidSession = signal<string | null>(null);
  readonly isAuthenticated = signal<boolean>(false);

  // Datos de pasos
  readonly steps = signal<OnboardingStep[]>([]);
  readonly totalStepsEstimated = signal<number>(0);
  readonly progress = signal<OnboardingProgress | null>(null);
  readonly optionsByStep = signal<Record<string, OnboardingOption[]>>({});
  readonly responses = signal<OnboardingResponsesMap>({});

  // Índice del step actual dentro de `steps`
  readonly currentStepIndex = signal<number>(0);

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
    this.optionsByStep.set(response.optionsByStep ?? {} as Record<string, OnboardingOption[]>);
    this.responses.set(response.responses ?? {} as OnboardingResponsesMap);

    // Por ahora dejamos que la pantalla decida el índice actual en base a `responses`.
    // Más adelante se puede mover esa lógica aquí si es necesario.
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