import { Component, inject } from "@angular/core";
import { OnboardingStateService } from "../../services/onboarding-state.service";

@Component({
  selector: "app-layout-step",
  standalone: true,
  imports: [],
  templateUrl: "./layout-step.component.html",
  styleUrl: "./layout-step.component.scss",
})
export class LayoutStepComponent {
  readonly onboardingState = inject(OnboardingStateService);

  get stepsArray(): number[] {
    const total = this.onboardingState.navigation()?.total ?? 0;
    return Array.from({ length: total }, (_, i) => i);
  }
}
