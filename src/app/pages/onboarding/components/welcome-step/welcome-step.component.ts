import { CommonModule } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { OnboardingStep } from '../../models/onboarding-step.model';

@Component({
  selector: 'app-welcome-step',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './welcome-step.component.html',
  styleUrl: './welcome-step.component.scss',
})
export class WelcomeStepComponent {
  readonly step = input.required<OnboardingStep>();
  readonly submit = output<void>();

  onContinue(): void {
    this.submit.emit();
  }
}
