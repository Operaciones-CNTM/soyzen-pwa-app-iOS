import { CommonModule } from "@angular/common";
import { Component, inject, input, output } from "@angular/core";
import { OnboardingStep } from "../../models/onboarding-step.model";
import { OnboardingStateService } from "../../services/onboarding-state.service";

@Component({
  selector: "app-info-step",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./info-step.component.html",
  styleUrl: "./info-step.component.scss",
})
export class InfoStepComponent {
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
