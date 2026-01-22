import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OnboardingOption, OnboardingStep } from '../../models/onboarding-step.model';

@Component({
  selector: 'app-multi-select-step',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './multi-select-step.component.html',
  styleUrl: './multi-select-step.component.scss',
})
export class MultiSelectStepComponent {
  @Input() step!: OnboardingStep;
  @Input() options: OnboardingOption[] = [];
  @Input() initialOptionIds: number[] = [];
  @Output() submit = new EventEmitter<{ optionIds: number[] }>();

  // La lógica de selección múltiple se añadirá más adelante.
}