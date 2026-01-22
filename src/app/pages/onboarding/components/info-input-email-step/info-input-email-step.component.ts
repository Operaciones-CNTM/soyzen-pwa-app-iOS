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
  selector: "app-info-input-email-step",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./info-input-email-step.component.html",
  styleUrl: "./info-input-email-step.component.scss",
})
export class InfoInputEmailStepComponent implements OnInit {
  readonly onboardingState = inject(OnboardingStateService);
  readonly step = input.required<OnboardingStep>();
  readonly initialValue = input<string | null>(null);
  readonly submit = output<{ textValue: string }>();
  readonly back = output<void>();

  readonly email = signal("");
  readonly showErrors = signal(false);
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
    () => this.hasRequiredError() || this.hasPatternError()
  );

  ngOnInit(): void {
    const rawInitial = this.initialValue() ?? "";
    this.email.set(rawInitial);

    const pattern = this.buildPatternFromMetadata(this.step());
    this.pattern.set(pattern);
  }

  onInput(value: string): void {
    this.email.set(value);
  }

  onBackClick(): void {
    this.back.emit();
  }

  onSubmit(): void {
    this.showErrors.set(true);
    if (this.isInvalid()) {
      return;
    }

    this.submit.emit({ textValue: this.email().trim() });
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
