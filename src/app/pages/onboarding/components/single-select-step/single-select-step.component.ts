import { CommonModule } from "@angular/common";
import {
  Component,
  effect,
  input,
  output,
  signal,
  untracked,
} from "@angular/core";
import {
  OnboardingOption,
  OnboardingStep,
} from "../../models/onboarding-step.model";
import { OnboardingNavigationComponent } from "../onboarding-navigation/onboarding-navigation.component";

@Component({
  selector: "app-single-select-step",
  standalone: true,
  imports: [CommonModule, OnboardingNavigationComponent],
  templateUrl: "./single-select-step.component.html",
  styleUrl: "./single-select-step.component.scss",
})
export class SingleSelectStepComponent {
  readonly step = input.required<OnboardingStep>();
  readonly options = input<OnboardingOption[]>([]);
  readonly initialOptionId = input<number | null>(null);
  readonly stepSubmit = output<{ optionId: number }>();
  readonly back = output<void>();

  readonly selectedId = signal<number | null>(null);
  readonly showErrors = signal(false);

  constructor() {
    effect(
      () => {
        const val = this.initialOptionId() ?? null;
        untracked(() => {
          if (this.selectedId() !== val) {
            this.selectedId.set(val);
          }
        });
      },
      { allowSignalWrites: true }
    );
  }

  onBack(): void {
    this.back.emit();
  }

  onSelect(id: number): void {
    this.selectedId.set(id);
  }

  onSubmit(): void {
    this.showErrors.set(true);

    const step = this.step();
    const selected = this.selectedId();

    if (step.isRequired && !selected) {
      return;
    }

    if (!selected) {
      return;
    }

    this.stepSubmit.emit({ optionId: selected });
  }
}
