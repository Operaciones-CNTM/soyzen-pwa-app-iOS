import { CommonModule } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import {
  OnboardingCompleteResponse,
  OnboardingStepMetadata,
} from '../../models/onboarding-step.model';

@Component({
  selector: 'app-conclusion-step',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './conclusion-step.component.html',
  styleUrl: './conclusion-step.component.scss',
})
export class ConclusionStepComponent {
  readonly summary = input<OnboardingCompleteResponse | null>(null);
  readonly metadata = input<OnboardingStepMetadata | null>(null);

  readonly startTrial = output<void>();
  readonly goHome = output<void>();

  // El backend ya resuelve placeholders ($name, $email, $comment),
  // aquí solo exponemos helpers reactivos.

  readonly title = computed(() => this.metadata()?.title ?? '');
  readonly subtitle = computed(() => this.metadata()?.subtitle ?? '');
  readonly subtitle2 = computed(() => this.metadata()?.subtitle_2 ?? '');

  readonly cardTitleTryAndBuy = computed(
    () => this.metadata()?.card_title_try_and_buy ?? '',
  );

  readonly cardTextTryAndBuy = computed(
    () => this.metadata()?.card_text_try_and_buy ?? '',
  );

  readonly buttonTryAndBuyLabel = computed(() =>
    this.metadata()?.button_try_and_buy ?? this.metadata()?.next_button_text ?? '',
  );

  readonly buttonHomeTryAndBuyLabel = computed(() =>
    this.metadata()?.button_home_try_and_buy ?? this.metadata()?.button_home ?? '',
  );

  readonly hasTryAndBuyCard = computed(() => {
    const meta = this.metadata();
    return !!(meta?.card_title_try_and_buy || meta?.card_text_try_and_buy);
  });

  onStartTrialClick(): void {
    this.startTrial.emit();
  }

  onGoHomeClick(): void {
    this.goHome.emit();
  }
}
