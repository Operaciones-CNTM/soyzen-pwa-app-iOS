import { computed, inject, Injectable, Signal, signal } from "@angular/core";
import {
  OnboardingProgress,
  OnboardingResponsesMap,
  OnboardingStartResponse,
  OnboardingStep,
  OnboardingStepsResponse,
  OnboardingOption,
  OnboardingStepResponse,
  OnboardingCurrentStepResponse,
  OnboardingNavigation,
} from "../models/onboarding-step.model";
import { AuthService } from "@shared/services/auth.service";

const HAS_COMPLETED_ONBOARDING_KEY = "hasCompletedOnboarding";

@Injectable({
  providedIn: "root",
})
export class OnboardingStateService {
  private readonly authService: AuthService = inject(AuthService);

  // Identificadores básicos
  readonly onboardingId = signal<number | null>(null);
  readonly uuidSession = signal<string | null>(null);
  readonly isAuthenticated = signal<boolean>(false);
  readonly isSubscribed = signal<boolean>(false);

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

  // Estado del onboarding (retornado en el login)
  private readonly _hasCompletedOnboarding = computed(() => {
    const hasCompletedOnboarding =
      this.authService.authData().hasCompletedOnboarding;
    localStorage.setItem(
      HAS_COMPLETED_ONBOARDING_KEY,
      hasCompletedOnboarding.toString()
    );
    return hasCompletedOnboarding;
  });

  constructor() {
    this.eventListenerStorage();
  }

  get hasCompletedOnboarding(): boolean {
    return this._hasCompletedOnboarding();
  }

  set hasCompletedOnboarding(value: string | null) {
    localStorage.setItem(HAS_COMPLETED_ONBOARDING_KEY, value ?? "false");
  }

  get hasCompletedOnboardingSignal(): Signal<boolean> {
    return this._hasCompletedOnboarding;
  }

  setStartResponse(start: OnboardingStartResponse): void {
    this.updateAuthState();
    this.onboardingId.set(start.onboardingId);
    this.uuidSession.set(start.uuidSession);
    this.totalStepsEstimated.set(start.totalStepsEstimated ?? 0);
  }

  setStepsResponse(response: OnboardingStepsResponse): void {
    this.updateAuthState();
    this.onboardingId.set(response.onboardingId);
    this.uuidSession.set(response.uuidSession);
    this.totalStepsEstimated.set(response.totalStepsEstimated);
    this.progress.set(response.progress);
    this.steps.set(response.steps ?? []);
    this.optionsByStep.set(
      response.optionsByStep ?? ({} as Record<string, OnboardingOption[]>)
    );
    this.responses.set(response.responses ?? ({} as OnboardingResponsesMap));
  }

  setCurrentStepResponse(response: OnboardingCurrentStepResponse): void {
    this.updateAuthState();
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

  private updateAuthState(): void {
    this.isAuthenticated.set(this.authService.isAuthenticated());
    this.isSubscribed.set(this.authService.isSubscribed());
  }

  private eventListenerStorage(): void {
    window.addEventListener("storage", (evento) => {
      if (
        evento.storageArea === localStorage &&
        evento.key === HAS_COMPLETED_ONBOARDING_KEY
      ) {
        this.hasCompletedOnboarding = evento.newValue;
      }
    });
  }
}
