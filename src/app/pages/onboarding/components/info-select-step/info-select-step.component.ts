import { CommonModule } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { OnboardingStep } from '../../models/onboarding-step.model';

@Component({
  selector: 'app-info-select-step',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './info-select-step.component.html',
  styleUrl: './info-select-step.component.scss',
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
