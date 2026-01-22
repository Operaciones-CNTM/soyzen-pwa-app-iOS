import { Component, OnInit, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { LayoutStepComponent } from './components/layout-step/layout-step.component';
import { OnboardingStateService } from './services/onboarding-state.service';
import { OnboardingApiService } from './services/onboarding-api.service';
import { OnboardingStep, OnboardingStepsResponse } from './models/onboarding-step.model';
import { OnboardingStepReference } from './models/onboarding-step-reference.enum';
import { WelcomeStepComponent } from './components/welcome-step/welcome-step.component';
import { InputNameStepComponent } from './components/input-name-step/input-name-step.component';
import { SingleSelectStepComponent } from './components/single-select-step/single-select-step.component';
import { MultiSelectStepComponent } from './components/multi-select-step/multi-select-step.component';
import { InfoStepComponent } from './components/info-step/info-step.component';
import { InfoSelectStepComponent } from './components/info-select-step/info-select-step.component';
import { InputEmailStepComponent } from './components/input-email-step/input-email-step.component';
import { InfoInputEmailStepComponent } from './components/info-input-email-step/info-input-email-step.component';
import { ConclusionStepComponent } from './components/conclusion-step/conclusion-step.component';

const SESSION_STORAGE_KEY = 'soyzen_onboarding_session';

@Component({
  selector: 'app-onboarding-page',
  standalone: true,
  imports: [
    CommonModule,
    LayoutStepComponent,
    WelcomeStepComponent,
    InputNameStepComponent,
    SingleSelectStepComponent,
    MultiSelectStepComponent,
    InfoStepComponent,
    InfoSelectStepComponent,
    InputEmailStepComponent,
    InfoInputEmailStepComponent,
    ConclusionStepComponent,
  ],
  templateUrl: './onboarding.page.html',
  styleUrl: './onboarding.page.scss',
})
export class OnboardingPageComponent implements OnInit {
  // Exponer enum al template
  readonly StepReference = OnboardingStepReference;

  readonly isLoading = signal(false);
  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly steps = computed(() => this.onboardingState.steps());

  readonly currentStep = computed<OnboardingStep | null>(() => {
    const index = this.onboardingState.currentStepIndex();
    const steps = this.steps();
    return steps.length ? steps[index] ?? steps[0] : null;
  });

  readonly completionSummary = computed(() => this.onboardingState.completionSummary());

  // Cuando el paso actual es CONCLUSION y aún no tenemos resumen,
  // llamamos al endpoint /complete para obtenerlo.
  private readonly loadCompletionEffect = effect(() => {
    const step = this.currentStep();
    const summary = this.onboardingState.completionSummary();
    const onboardingId = this.onboardingState.onboardingId();
    const sessionId = this.onboardingState.uuidSession();

    if (!step || step.reference !== OnboardingStepReference.CONCLUSION) return;
    if (!onboardingId || summary) return;

    this.isLoading.set(true);
    this.onboardingApi.complete(onboardingId, sessionId).subscribe({
      next: (completeResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(null);
        this.onboardingState.setCompletionSummary(completeResponse);
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('Ha ocurrido un error al completar tu onboarding. Por favor, inténtalo de nuevo.');
      },
    });
  });

  constructor(
    private readonly onboardingState: OnboardingStateService,
    private readonly onboardingApi: OnboardingApiService,
    private readonly router: Router,
  ) {}

  ngOnInit(): void {
    this.bootstrapOnboarding();
  }

  getResponseText(stepId: number): string | null {
    const responses = this.onboardingState.responses();
    const key = String(stepId);
    return responses[key]?.textValue ?? null;
  }

  getOptions(stepId: number) {
    const optionsByStep = this.onboardingState.optionsByStep();
    return optionsByStep[String(stepId)] ?? [];
  }

  getSelectedOptionId(stepId: number): number | null {
    const responses = this.onboardingState.responses();
    const r = responses[String(stepId)];
    if (!r) return null;
    if (typeof r.optionId === 'number') return r.optionId;
    if (Array.isArray(r.optionIds) && r.optionIds.length) return r.optionIds[0] ?? null;
    return null;
  }

  getSelectedOptionIds(stepId: number): number[] {
    const responses = this.onboardingState.responses();
    const r = responses[String(stepId)];
    if (!r) return [];
    if (Array.isArray(r.optionIds)) return r.optionIds;
    if (typeof r.optionId === 'number') return [r.optionId];
    return [];
  }

  onWelcomeSubmit(): void {
    const step = this.currentStep();
    if (!step) return;
    this.submitStep(step, {});
  }

  onInputNameSubmit(textValue: string): void {
    const step = this.currentStep();
    if (!step) return;
    this.submitStep(step, { textValue });
  }

  onSingleSelectSubmit(optionId: number): void {
    const step = this.currentStep();
    if (!step) return;
    this.submitStep(step, { optionId });
  }

  onMultiSelectSubmit(optionIds: number[]): void {
    const step = this.currentStep();
    if (!step) return;
    this.submitStep(step, { optionIds });
  }

  onInputEmailSubmit(textValue: string): void {
    const step = this.currentStep();
    if (!step) return;
    this.submitStep(step, { textValue });
  }

  onInfoStepNext(): void {
    const step = this.currentStep();
    if (!step) return;
    this.submitStep(step, {});
  }

  onInfoStepBack(): void {
    this.onboardingState.goToPreviousStep();
  }

  onInfoSelectNext(): void {
    const step = this.currentStep();
    if (!step) return;
    this.submitStep(step, {});
  }

  onInfoSelectBack(): void {
    this.onboardingState.goToPreviousStep();
  }

  onInfoInputEmailSubmit(textValue: string): void {
    const step = this.currentStep();
    if (!step) return;
    this.submitStep(step, { textValue });
  }

  onInfoInputEmailBack(): void {
    this.onboardingState.goToPreviousStep();
  }

  onConclusionStartTrial(): void {
    const onboardingId = this.onboardingState.onboardingId();
    const sessionId = this.onboardingState.uuidSession();
    if (!onboardingId) return;

    this.isSubmitting.set(true);
    this.onboardingApi.markSubscriptionInterest(onboardingId, sessionId).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.errorMessage.set(null);
      },
      error: () => {
        this.isSubmitting.set(false);
        this.errorMessage.set('No hemos podido registrar tu interés en la suscripción. Inténtalo de nuevo más tarde.');
      },
    });
  }

  onConclusionGoHome(): void {
    this.onCloseOnboarding();
  }

  onCloseOnboarding(): void {
    this.router.navigate(['/home']);
  }

  private bootstrapOnboarding(): void {
    const onboardingId = this.onboardingState.onboardingId();
    const existingSession =
      this.onboardingState.uuidSession() || localStorage.getItem(SESSION_STORAGE_KEY);

    if (onboardingId) {
      this.loadSteps(onboardingId, existingSession);
      return;
    }

    this.isLoading.set(true);
    this.onboardingApi.start(existingSession).subscribe({
      next: (startResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(null);
        this.onboardingState.setStartResponse(startResponse);
        localStorage.setItem(SESSION_STORAGE_KEY, startResponse.uuidSession);
        this.loadSteps(startResponse.onboardingId, startResponse.uuidSession);
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('Ha ocurrido un error al iniciar tu experiencia. Por favor, recarga la página.');
      },
    });
  }

  private loadSteps(onboardingId: number, sessionId: string | null): void {
    this.isLoading.set(true);
    this.onboardingApi.getSteps(onboardingId, sessionId).subscribe({
      next: (response: OnboardingStepsResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(null);
        this.onboardingState.setStepsResponse(response);
        this.onboardingState.setCurrentStepIndex(0);
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('No hemos podido cargar tus pasos de onboarding. Inténtalo de nuevo en unos momentos.');
      },
    });
  }

  private submitStep(step: OnboardingStep, payload: unknown): void {
    const onboardingId = this.onboardingState.onboardingId();
    const sessionId = this.onboardingState.uuidSession();

    if (!onboardingId) return;

    this.isSubmitting.set(true);
    this.onboardingApi.updateStep(onboardingId, step.id, payload, sessionId).subscribe({
      next: (response: OnboardingStepsResponse) => {
        this.isSubmitting.set(false);
        this.errorMessage.set(null);
        this.onboardingState.setStepsResponse(response);
        this.onboardingState.goToNextStep();
      },
      error: () => {
        this.isSubmitting.set(false);
        this.errorMessage.set('No se ha podido guardar tu respuesta. Revisa tu conexión e inténtalo de nuevo.');
      },
    });
  }
}
