import { CommonModule } from "@angular/common";
import { Component, computed, input, output } from "@angular/core";
import { OnboardingStepMetadata } from "../../models/onboarding-step.model";

@Component({
  selector: "app-conclusion-step",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./conclusion-step.component.html",
  styleUrl: "./conclusion-step.component.scss",
})
export class ConclusionStepComponent {
  readonly isSubscribed = input<boolean>(false);
  readonly metadata = input<OnboardingStepMetadata | null>(null);

  readonly startTrial = output<void>();
  readonly goHome = output<void>();

  // aquí solo exponemos helpers reactivos.

  readonly title = computed(() => this.metadata()?.title ?? "");
  readonly subtitle = computed(() => this.metadata()?.subtitle ?? "");
  readonly subtitle2 = computed(() => this.metadata()?.subtitle_2 ?? "");

  readonly cardTitleTryAndBuy = computed(
    () => this.metadata()?.card_title_try_and_buy ?? ""
  );

  readonly cardTextTryAndBuy = computed(
    () => this.metadata()?.card_text_try_and_buy ?? ""
  );

  readonly buttonTryAndBuyLabel = computed(
    () => this.metadata()?.button_try_and_buy ?? ""
  );

  readonly buttonHomeTryAndBuyLabel = computed(
    () => this.metadata()?.button_home_try_and_buy ?? ""
  );

  readonly buttonHomeLabel = computed(() => this.metadata()?.button_home ?? "");

  onStartTrialClick(): void {
    this.startTrial.emit();
  }

  onGoHomeClick(): void {
    this.goHome.emit();
  }
}
