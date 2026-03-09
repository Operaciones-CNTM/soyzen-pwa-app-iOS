import { CommonModule } from "@angular/common";
import {
  Component,
  OnInit,
  computed,
  effect,
  input,
  output,
  signal,
  untracked,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { OnboardingStep } from "../../models/onboarding-step.model";
import { OnboardingNavigationComponent } from "../onboarding-navigation/onboarding-navigation.component";

@Component({
  selector: "app-info-input-email-step",
  standalone: true,
  imports: [CommonModule, FormsModule, OnboardingNavigationComponent],
  templateUrl: "./info-input-email-step.component.html",
  styleUrl: "./info-input-email-step.component.scss",
})
export class InfoInputEmailStepComponent implements OnInit {
  readonly step = input.required<OnboardingStep>();
  readonly initialValue = input<string | null>(null);
  readonly serverError = input<string | null>(null);
  readonly stepSubmit = output<{ textValue: string }>();
  readonly back = output<void>();

  constructor() {
    effect(
      () => {
        const val = this.initialValue() ?? "";
        untracked(() => {
          if (this.email() !== val) {
            this.email.set(val);
          }
        });
      },
      { allowSignalWrites: true }
    );

    effect(
      () => {
        const err = this.serverError();
        untracked(() => this.serverErrorMessage.set(err));
      },
      { allowSignalWrites: true }
    );
  }

  readonly email = signal("");
  readonly showErrors = signal(false);
  readonly serverErrorMessage = signal<string | null>(null);
  private readonly pattern = signal<RegExp | null>(null);

  readonly hasRequiredError = computed(() => {
    const step = this.step();
    const value = this.email().trim();
    return step.isRequired && !value;
  });

  readonly hasPatternError = computed(() => {
    const value = this.email().trim();
    const pattern = this.pattern();
    if (!pattern || !value) return false;
    return !pattern.test(value);
  });

  readonly isInvalid = computed(
    () =>
      this.hasRequiredError() ||
      this.hasPatternError() ||
      !!this.serverErrorMessage()
  );

  ngOnInit(): void {
    const pattern = this.buildPatternFromMetadata(this.step());
    this.pattern.set(pattern);
  }

  onInput(value: string): void {
    this.email.set(value);
    this.serverErrorMessage.set(null);
  }

  onBackClick(): void {
    this.back.emit();
  }

  onSubmit(): void {
    this.showErrors.set(true);
    if (this.isInvalid()) {
      return;
    }

    this.stepSubmit.emit({ textValue: this.email().trim() });
  }

  private buildPatternFromMetadata(step: OnboardingStep): RegExp | null {
    const raw = (step.metadata?.regex as string | undefined) ?? undefined;
    if (!raw) return null;

    let source = raw.trim();

    if (source.startsWith("/") && source.lastIndexOf("/") > 0) {
      source = source.slice(1, source.lastIndexOf("/"));
    }

    try {
      return new RegExp(source);
    } catch {
      return null;
    }
  }
}
