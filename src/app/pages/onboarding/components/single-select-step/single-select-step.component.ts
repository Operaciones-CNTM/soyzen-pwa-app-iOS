import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OnboardingOption, OnboardingStep } from '../../models/onboarding-step.model';

@Component({
  selector: 'app-single-select-step',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './single-select-step.component.html',
  styleUrl: './single-select-step.component.scss',
})
export class SingleSelectStepComponent {
  @Input() step!: OnboardingStep;
  @Input() options: OnboardingOption[] = [];
  @Input() initialOptionId: number | null = null;
  @Output() submit = new EventEmitter<{ optionId: number }>();

  // La lógica de selección simple se añadirá más adelante.
}