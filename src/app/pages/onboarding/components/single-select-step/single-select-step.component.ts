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
  selector: "app-single-select-step",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./single-select-step.component.html",
  styleUrl: "./single-select-step.component.scss",
})
export class SingleSelectStepComponent implements OnInit {
  readonly onboardingState = inject(OnboardingStateService);
  readonly step = input.required<OnboardingStep>();
  readonly options = input<OnboardingOption[]>([]);
  readonly initialOptionId = input<number | null>(null);
  readonly submit = output<{ optionId: number }>();
  readonly back = output<void>();

  onBack(): void {
    this.back.emit();
  }

  readonly selectedId = signal<number | null>(null);
  readonly showErrors = signal(false);

  ngOnInit(): void {
    this.selectedId.set(this.initialOptionId());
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

    this.submit.emit({ optionId: selected });
  }
}
