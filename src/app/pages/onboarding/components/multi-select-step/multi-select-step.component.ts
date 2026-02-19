import { CommonModule } from "@angular/common";
import {
  Component,
  input,
  OnChanges,
  output,
  signal,
  SimpleChanges,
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
export class MultiSelectStepComponent implements OnChanges {
  readonly step = input.required<OnboardingStep>();
  readonly options = input<OnboardingOption[]>([]);
  readonly initialOptionIds = input<number[]>([]);
  readonly stepSubmit = output<{ optionIds: number[] }>();
  readonly back = output<void>();

  readonly selectedIds = signal<Set<number>>(new Set<number>());
  readonly showErrors = signal(false);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["initialOptionIds"] && this.initialOptionIds().length > 0) {
      this.selectedIds.set(new Set(this.initialOptionIds()));
    }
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
