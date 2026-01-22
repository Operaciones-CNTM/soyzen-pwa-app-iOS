import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OnboardingStep } from '../../models/onboarding-step.model';

@Component({
  selector: 'app-info-select-step',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './info-select-step.component.html',
  styleUrl: './info-select-step.component.scss',
})
export class InfoSelectStepComponent {
  @Input() step!: OnboardingStep;
}