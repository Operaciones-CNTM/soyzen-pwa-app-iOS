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
  selector: "app-multi-select-step",
  standalone: true,
  imports: [CommonModule, OnboardingNavigationComponent],
  templateUrl: "./multi-select-step.component.html",
  styleUrl: "./multi-select-step.component.scss",
})
export class MultiSelectStepComponent {
  readonly step = input.required<OnboardingStep>();
  readonly options = input<OnboardingOption[]>([]);
  readonly initialOptionIds = input<number[]>([]);
  readonly stepSubmit = output<{ optionIds: number[] }>();
  readonly back = output<void>();

  readonly selectedIds = signal<Set<number>>(new Set<number>());
  readonly showErrors = signal(false);

  constructor() {
    /*effect(
      () => {
        const incomingIds = this.initialOptionIds() ?? [];

        const currentSet = untracked(() => this.selectedIds());

        const hasChanged =
          incomingIds.length !== currentSet.size ||
          incomingIds.some((id) => !currentSet.has(id));

        if (hasChanged) {
          untracked(() => {
            this.selectedIds.set(new Set(incomingIds));
          });
        }
      },
      { allowSignalWrites: true }
    );*/
  }

  onBack(): void {
    this.back.emit();
  }

  isSelected(id: number): boolean {
    return this.selectedIds().has(id);
  }

  onToggle(id: number): void {
    const next = new Set(this.selectedIds());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.selectedIds.set(next);
  }

  onSubmit(): void {
    this.showErrors.set(true);

    const step = this.step();
    const selected = this.selectedIds();

    if (step.isRequired && selected.size === 0) {
      return;
    }

    const optionIds = Array.from(selected);
    this.stepSubmit.emit({ optionIds });
  }
}
