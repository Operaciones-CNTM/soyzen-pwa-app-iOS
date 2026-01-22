import { CommonModule } from "@angular/common";
import {
  Component,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { OnboardingStep } from "../../models/onboarding-step.model";
import { OnboardingStateService } from "../../services/onboarding-state.service";

@Component({
  selector: "app-input-name-step",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./input-name-step.component.html",
  styleUrl: "./input-name-step.component.scss",
})
export class InputNameStepComponent implements OnInit {
  readonly onboardingState = inject(OnboardingStateService);
  readonly step = input.required<OnboardingStep>();
  readonly initialValue = input<string | null>(null);
  readonly submit = output<{ textValue: string }>();
  readonly back = output<void>();

  onBack(): void {
    this.back.emit();
  }

  readonly name = signal("");
  readonly showErrors = signal(false);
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
    () => this.hasRequiredError() || this.hasPatternError()
  );

  ngOnInit(): void {
    const rawInitial = this.initialValue() ?? "";
    this.name.set(rawInitial);

    const pattern = this.buildPatternFromMetadata(this.step());
    this.pattern.set(pattern);
  }

  onInput(value: string): void {
    this.name.set(value);
  }

  onSubmit(): void {
    this.showErrors.set(true);
    if (this.isInvalid()) {
      return;
    }

    this.submit.emit({ textValue: this.name().trim() });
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
