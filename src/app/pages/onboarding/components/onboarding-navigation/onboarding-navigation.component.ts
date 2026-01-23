import { CommonModule } from "@angular/common";
import { Component, inject, input, output } from "@angular/core";
import { OnboardingStep } from "../../models/onboarding-step.model";
import { OnboardingStateService } from "../../services/onboarding-state.service";

@Component({
  selector: "app-onboarding-navigation",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./onboarding-navigation.component.html",
  styleUrl: "./onboarding-navigation.component.scss",
})
export class OnboardingNavigationComponent {
  readonly onboardingState = inject(OnboardingStateService);

  readonly step = input.required<OnboardingStep>();
  readonly nextDisabled = input<boolean>(false);
  readonly isSubmit = input<boolean>(false);

  readonly next = output<void>();
  readonly back = output<void>();

  onNext(event: Event): void {
    event.preventDefault();
    this.next.emit();
  }

  onBack(event: Event): void {
    event.preventDefault();
    this.back.emit();
  }
}
