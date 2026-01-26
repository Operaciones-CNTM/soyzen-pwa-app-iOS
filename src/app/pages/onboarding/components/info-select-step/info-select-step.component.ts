import { CommonModule } from "@angular/common";
import { Component, inject, input, output } from "@angular/core";
import { OnboardingStep } from "../../models/onboarding-step.model";
import { OnboardingNavigationComponent } from "../onboarding-navigation/onboarding-navigation.component";

@Component({
  selector: "app-info-select-step",
  standalone: true,
  imports: [CommonModule, OnboardingNavigationComponent],
  templateUrl: "./info-select-step.component.html",
  styleUrl: "./info-select-step.component.scss",
})
export class InfoSelectStepComponent {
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
