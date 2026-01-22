import { CommonModule } from "@angular/common";
import { Component, inject, input, output } from "@angular/core";
import { OnboardingStep } from "../../models/onboarding-step.model";
import { OnboardingStateService } from "../../services/onboarding-state.service";

@Component({
  selector: "app-info-select-step",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./info-select-step.component.html",
  styleUrl: "./info-select-step.component.scss",
})
export class InfoSelectStepComponent {
  readonly onboardingState = inject(OnboardingStateService);
  readonly step = input.required<OnboardingStep>();
  readonly proceed = output<void>();
  readonly back = output<void>();

  onNextClick(): void {
    this.proceed.emit();
  }

  onBackClick(): void {
    this.back.emit();
  }
}
