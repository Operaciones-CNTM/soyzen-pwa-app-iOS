import { CommonModule } from "@angular/common";
import { Component, input, output } from "@angular/core";
import { OnboardingStep } from "../../models/onboarding-step.model";
import { OnboardingNavigationComponent } from "../onboarding-navigation/onboarding-navigation.component";

@Component({
  selector: "app-welcome-step",
  standalone: true,
  imports: [CommonModule, OnboardingNavigationComponent],
  templateUrl: "./welcome-step.component.html",
  styleUrl: "./welcome-step.component.scss",
})
export class WelcomeStepComponent {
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
