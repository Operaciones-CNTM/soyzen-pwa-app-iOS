import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { Router } from "@angular/router";
import { LayoutStepComponent } from "./components/layout-step/layout-step.component";
import { OnboardingStateService } from "./services/onboarding-state.service";
import { OnboardingApiService } from "./services/onboarding-api.service";
import {
  OnboardingStep,
  OnboardingCurrentStepResponse,
  OnboardingStepResponse,
} from "./models/onboarding-step.model";
import { OnboardingStepReference } from "./models/onboarding-step-reference.enum";
import { WelcomeStepComponent } from "./components/welcome-step/welcome-step.component";
import { InputNameStepComponent } from "./components/input-name-step/input-name-step.component";
import { SingleSelectStepComponent } from "./components/single-select-step/single-select-step.component";
import { MultiSelectStepComponent } from "./components/multi-select-step/multi-select-step.component";
import { InfoStepComponent } from "./components/info-step/info-step.component";
import { InfoSelectStepComponent } from "./components/info-select-step/info-select-step.component";
import { InputEmailStepComponent } from "./components/input-email-step/input-email-step.component";
import { InfoInputEmailStepComponent } from "./components/info-input-email-step/info-input-email-step.component";
import { ConclusionStepComponent } from "./components/conclusion-step/conclusion-step.component";
import { AuthService } from "@shared/services/auth.service";
import { SubscriptionNavigationService } from "@shared/services/subscription-navigation.service";
import { EventCatcherService } from "@shared/services/event-catcher.service";
import { IOnboardingAnswer } from "@shared/interfaces/event-catcher.interface";
import {
  SOYZEN_ONBOARDING_QUESTIONNAIRE_ID,
  mapStepToOnboardingAnswer,
} from "./utils/onboarding-event.mapper";

const SESSION_STORAGE_KEY = "soyzen_onboarding_session";
const ONBOARDING_ID_STORAGE_KEY = "soyzen_onboarding_id";
const ONBOARDING_STARTED_AT_KEY = "soyzen_onboarding_started_at";
const ONBOARDING_ANSWERS_KEY = "soyzen_onboarding_answers";
const ONBOARDING_EVENT_SENT_PREFIX = "soyzen_onboarding_event_sent_";

@Component({
  selector: "app-onboarding-page",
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
  templateUrl: "./onboarding.page.html",
  styleUrl: "./onboarding.page.scss",
})
export class OnboardingPageComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly eventCatcherService = inject(EventCatcherService);

  // Exponer enum al template
  readonly StepReference = OnboardingStepReference;

  readonly isLoading = signal(false);
  readonly isSubmitting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly inputServerError = signal<string | null>(null);

  readonly currentStep = computed<OnboardingStep | null>(() =>
    this.onboardingState.currentStep()
  );
  readonly currentOptions = computed(() =>
    this.onboardingState.currentOptions()
  );
  readonly currentResponse = computed(() =>
    this.onboardingState.currentResponse()
  );

  readonly isMobile = signal<boolean>(false);

  private readonly collectedAnswers = signal<IOnboardingAnswer[]>([]);

  constructor(
    readonly onboardingState: OnboardingStateService,
    private readonly onboardingApi: OnboardingApiService,
    private readonly router: Router,
    private readonly subscriptionNavigationService: SubscriptionNavigationService
  ) {}

  ngOnInit(): void {
    this.restoreCollectedAnswers();
    this.bootstrapOnboarding();
  }

  currentTextResponse(): string | null {
    const r = this.onboardingState.currentResponse();
    return r?.textValue ?? null;
  }

  currentSelectedOptionId(): number | null {
    const r = this.onboardingState.currentResponse();
    if (!r) return null;
    if (typeof r.optionId === "number") return r.optionId;
    if (Array.isArray(r.optionIds) && r.optionIds.length)
      return r.optionIds[0] ?? null;
    return null;
  }

  currentSelectedOptionIds(): number[] {
    const r = this.onboardingState.currentResponse();
    if (!r) return [];
    if (Array.isArray(r.optionIds)) return r.optionIds;
    if (typeof r.optionId === "number") return [r.optionId];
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
    this.inputServerError.set(null);
    this.submitStep(step, { textValue });
  }

  onSingleSelectSubmit(optionId: number): void {
    const step = this.currentStep();
    if (!step) return;
    this.inputServerError.set(null);
    this.submitStep(step, { optionId });
  }

  onMultiSelectSubmit(optionIds: number[]): void {
    const step = this.currentStep();
    if (!step) return;
    this.inputServerError.set(null);
    this.submitStep(step, { optionIds });
  }

  onInputEmailSubmit(textValue: string): void {
    const step = this.currentStep();
    if (!step) return;
    this.inputServerError.set(null);
    this.submitStep(step, { textValue });
  }

  onInfoStepNext(): void {
    const step = this.currentStep();
    if (!step) return;
    this.submitStep(step, {});
  }

  onInfoStepBack(): void {
    this.loadPreviousStep();
  }

  onInfoSelectNext(): void {
    const step = this.currentStep();
    if (!step) return;
    this.submitStep(step, {});
  }

  onInfoSelectBack(): void {
    this.loadPreviousStep();
  }

  onInfoInputEmailSubmit(textValue: string): void {
    const step = this.currentStep();
    if (!step) return;
    this.inputServerError.set(null);
    this.submitStep(step, { textValue });
  }

  onInfoInputEmailBack(): void {
    this.loadPreviousStep();
  }

  onConclusionStartTrial(): void {
    const onboardingId = this.onboardingState.onboardingId();
    const sessionId = this.onboardingState.uuidSession();
    if (onboardingId) {
      this.isSubmitting.set(true);
      this.onboardingApi
        .markSubscriptionInterest(onboardingId, sessionId)
        .subscribe({
          next: () => {
            this.isSubmitting.set(false);
            this.errorMessage.set(null);
          },
          error: () => {
            this.isSubmitting.set(false);
            this.errorMessage.set(
              "No hemos podido registrar tu interés en la suscripción. Inténtalo de nuevo más tarde."
            );
          },
        });
    }

    this.goToTryAndBuyOrPaywall();
  }

  onConclusionGoHome(): void {
    this.onCloseOnboarding();
  }

  onCloseOnboarding(): void {
    this.router.navigate(["/home"]);
  }

  private goToTryAndBuyOrPaywall(): void {
    this.subscriptionNavigationService.navigateToSubscription();
  }

  private loadPreviousStep(): void {
    const onboardingId = this.onboardingState.onboardingId();
    const sessionId = this.onboardingState.uuidSession();
    const step = this.currentStep();

    if (!onboardingId || !step) return;

    this.isLoading.set(true);
    this.onboardingApi
      .getPreviousStep(onboardingId, step.id, sessionId)
      .subscribe({
        next: (response: OnboardingCurrentStepResponse) => {
          this.isLoading.set(false);
          this.errorMessage.set(null);
          this.onboardingState.setCurrentStepResponse(response);
          this.handleStepNavigation(response);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessage.set("No hay más pasos anteriores en este flujo.");
        },
      });
  }

  private handleStepNavigation(response: OnboardingCurrentStepResponse): void {
    const isConclusion =
      response.step.reference === OnboardingStepReference.CONCLUSION;
    const isSuccessUrl = this.router.url.endsWith("/success");

    if (isConclusion && !isSuccessUrl) {
      this.router.navigate(["/onboarding/success"], { replaceUrl: true });
    } else if (!isConclusion && isSuccessUrl) {
      this.router.navigate(["/onboarding"], { replaceUrl: true });
    }
  }

  private bootstrapOnboarding(): void {
    // Prioridad: estado en memoria → localStorage
    const storedOnboardingIdRaw = localStorage.getItem(
      ONBOARDING_ID_STORAGE_KEY
    );
    const storedOnboardingId = storedOnboardingIdRaw
      ? Number(storedOnboardingIdRaw)
      : null;

    const onboardingId =
      this.onboardingState.onboardingId() ?? storedOnboardingId;
    const existingSession =
      this.onboardingState.uuidSession() ||
      localStorage.getItem(SESSION_STORAGE_KEY);

    // Si ya conocemos onboardingId (en memoria o localStorage),
    // podemos ir directo al paso actual sin llamar a /start de nuevo.
    if (onboardingId) {
      this.ensureStartedAt();
      this.loadCurrentStep(onboardingId, existingSession);
      return;
    }

    this.startOnboarding(existingSession);
  }

  private startOnboarding(existingSession: string | null): void {
    // No tenemos onboarding creado aún → llamamos a /start una sola vez.
    this.isLoading.set(true);
    this.onboardingApi.start(existingSession).subscribe({
      next: (startResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(null);
        this.onboardingState.setStartResponse(startResponse);
        localStorage.setItem(SESSION_STORAGE_KEY, startResponse.uuidSession);
        const previousOnboardingId = localStorage.getItem(
          ONBOARDING_ID_STORAGE_KEY
        );
        const nextOnboardingId = String(startResponse.onboardingId);
        localStorage.setItem(ONBOARDING_ID_STORAGE_KEY, nextOnboardingId);
        if (previousOnboardingId !== nextOnboardingId) {
          this.collectedAnswers.set([]);
          this.persistCollectedAnswers();
          this.ensureStartedAt(true);
        } else {
          this.ensureStartedAt();
        }
        this.loadCurrentStep(
          startResponse.onboardingId,
          startResponse.uuidSession
        );
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set(
          "Ha ocurrido un error al iniciar tu experiencia. Por favor, recarga la página."
        );
      },
    });
  }

  private loadCurrentStep(
    onboardingId: number,
    sessionId: string | null
  ): void {
    this.isLoading.set(true);
    this.onboardingApi.getCurrentStep(onboardingId, sessionId).subscribe({
      next: (response: OnboardingCurrentStepResponse) => {
        this.isLoading.set(false);
        this.errorMessage.set(null);
        this.onboardingState.setCurrentStepResponse(response);
        this.handleStepNavigation(response);
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set(
          "No hemos podido cargar tu paso de onboarding. Inténtalo de nuevo en unos momentos."
        );
      },
    });
  }

  private submitStep(
    step: OnboardingStep,
    payload: OnboardingStepResponse
  ): void {
    const onboardingId = this.onboardingState.onboardingId();
    const sessionId = this.onboardingState.uuidSession();

    if (!onboardingId) return;

    this.isSubmitting.set(true);
    this.onboardingApi
      .updateStep(onboardingId, step.id, payload, sessionId)
      .subscribe({
        next: (response: OnboardingCurrentStepResponse) => {
          this.isSubmitting.set(false);
          this.errorMessage.set(null);
          this.inputServerError.set(null);
          this.captureAnswer(step, payload);
          this.onboardingState.setCurrentStepResponse(response);
          if (step.isFinalQuestion) {
            this.emitOnboardingEvent(onboardingId);
          }
          this.handleStepNavigation(response);
          if (response.user) {
            try {
              this.authService.updateAllAuthData(response.user);
            } catch (authError) {
              console.error(
                "No se pudo actualizar la sesión tras el onboarding",
                authError
              );
            }
          }
        },
        error: (error) => {
          this.isSubmitting.set(false);
          if (error?.status === 400) {
            const msg =
              error?.error?.message ||
              "Ha ocurrido un error de validación. Revisa el campo e inténtalo de nuevo.";
            this.inputServerError.set(Array.isArray(msg) ? msg[0] : msg);
          } else {
            this.errorMessage.set(
              error?.error?.message ||
                "No se ha podido guardar tu respuesta. Revisa tu conexión e inténtalo de nuevo."
            );
          }
        },
      });
  }

  private captureAnswer(
    step: OnboardingStep,
    payload: OnboardingStepResponse
  ): void {
    const answer = mapStepToOnboardingAnswer(
      step,
      payload,
      this.onboardingState.currentOptions()
    );
    if (!answer) return;

    const withoutSameQuestion = this.collectedAnswers().filter(
      (item) => item.question_id !== answer.question_id
    );
    this.collectedAnswers.set([...withoutSameQuestion, answer]);
    this.persistCollectedAnswers();
  }

  private emitOnboardingEvent(onboardingId: number): void {
    const sentKey = `${ONBOARDING_EVENT_SENT_PREFIX}${onboardingId}`;
    if (sessionStorage.getItem(sentKey) === "1") {
      return;
    }

    const answers = this.collectedAnswers();
    if (!answers.length) {
      return;
    }

    this.eventCatcherService.trackOnboarding({
      questionnaire_id: SOYZEN_ONBOARDING_QUESTIONNAIRE_ID,
      duration_seconds: this.resolveDurationSeconds(),
      answers,
    });

    sessionStorage.setItem(sentKey, "1");
    localStorage.removeItem(ONBOARDING_ANSWERS_KEY);
    localStorage.removeItem(ONBOARDING_STARTED_AT_KEY);
  }

  private ensureStartedAt(forceReset = false): void {
    if (forceReset || !localStorage.getItem(ONBOARDING_STARTED_AT_KEY)) {
      localStorage.setItem(ONBOARDING_STARTED_AT_KEY, String(Date.now()));
    }
  }

  private resolveDurationSeconds(): number {
    const startedAtRaw = localStorage.getItem(ONBOARDING_STARTED_AT_KEY);
    const startedAt = startedAtRaw ? Number(startedAtRaw) : Date.now();
    if (!Number.isFinite(startedAt) || startedAt <= 0) {
      return 0;
    }
    return Math.max(0, Math.round((Date.now() - startedAt) / 1000));
  }

  private restoreCollectedAnswers(): void {
    try {
      const raw = localStorage.getItem(ONBOARDING_ANSWERS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as IOnboardingAnswer[];
      if (Array.isArray(parsed)) {
        this.collectedAnswers.set(parsed);
      }
    } catch {
      this.collectedAnswers.set([]);
    }
  }

  private persistCollectedAnswers(): void {
    localStorage.setItem(
      ONBOARDING_ANSWERS_KEY,
      JSON.stringify(this.collectedAnswers())
    );
  }
}
