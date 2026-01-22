import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OnboardingStep } from '../../models/onboarding-step.model';

@Component({
  selector: 'app-info-step',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './info-step.component.html',
  styleUrl: './info-step.component.scss',
})
export class InfoStepComponent {
  @Input() step!: OnboardingStep;
}