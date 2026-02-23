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
  selector: "app-input-name-step",
  standalone: true,
  imports: [CommonModule, FormsModule, OnboardingNavigationComponent],
  templateUrl: "./input-name-step.component.html",
  styleUrl: "./input-name-step.component.scss",
})
export class InputNameStepComponent implements OnInit {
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
          if (this.name() !== val) {
            this.name.set(val);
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

  onBack(): void {
    this.back.emit();
  }

  readonly name = signal("");
  readonly showErrors = signal(false);
  readonly serverErrorMessage = signal<string | null>(null);
  private readonly pattern = signal<RegExp | null>(null);

  readonly hasRequiredError = computed(() => {
    const step = this.step();
    const value = this.name().trim();
    return step.isRequired && !value;
  });

  readonly hasPatternError = computed(() => {
    const value = this.name().trim();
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
    this.name.set(value);
    this.serverErrorMessage.set(null);
  }

  onSubmit(): void {
    this.showErrors.set(true);
    if (this.isInvalid()) {
      return;
    }

    this.stepSubmit.emit({ textValue: this.name().trim() });
  }

  private buildPatternFromMetadata(step: OnboardingStep): RegExp | null {
    const raw = (step.metadata?.regex as string | undefined) ?? undefined;
    if (!raw) return null;

    let source = raw.trim();

    // Admitimos tanto "^...$" como "/^...$/" del backend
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
