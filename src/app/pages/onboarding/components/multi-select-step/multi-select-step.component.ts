import { CommonModule } from "@angular/common";
import {
  Component,
  OnInit,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import {
  OnboardingOption,
  OnboardingStep,
} from "../../models/onboarding-step.model";
import { OnboardingStateService } from "../../services/onboarding-state.service";

@Component({
  selector: "app-multi-select-step",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./multi-select-step.component.html",
  styleUrl: "./multi-select-step.component.scss",
})
export class MultiSelectStepComponent implements OnInit {
  readonly onboardingState = inject(OnboardingStateService);
  readonly step = input.required<OnboardingStep>();
  readonly options = input<OnboardingOption[]>([]);
  readonly initialOptionIds = input<number[]>([]);
  readonly submit = output<{ optionIds: number[] }>();
  readonly back = output<void>();

  onBack(): void {
    this.back.emit();
  }

  readonly selectedIds = signal<Set<number>>(new Set<number>());
  readonly showErrors = signal(false);

  ngOnInit(): void {
    this.selectedIds.set(new Set(this.initialOptionIds() ?? []));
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
    this.submit.emit({ optionIds });
  }
}
