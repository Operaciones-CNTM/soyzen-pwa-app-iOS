import { CommonModule } from "@angular/common";
import { Component, inject, input, output } from "@angular/core";
import { OnboardingStep } from "../../models/onboarding-step.model";
import { OnboardingStateService } from "../../services/onboarding-state.service";

@Component({
  selector: "app-welcome-step",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./welcome-step.component.html",
  styleUrl: "./welcome-step.component.scss",
})
export class WelcomeStepComponent {
  readonly onboardingState = inject(OnboardingStateService);
  readonly step = input.required<OnboardingStep>();
  readonly submit = output<void>();
  readonly back = output<void>();

  onContinue(): void {
    this.submit.emit();
  }

  onBack(): void {
    this.back.emit();
  }
}
