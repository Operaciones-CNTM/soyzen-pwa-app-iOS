import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OnboardingStep } from '../../models/onboarding-step.model';

@Component({
  selector: 'app-input-name-step',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './input-name-step.component.html',
  styleUrl: './input-name-step.component.scss',
})
export class InputNameStepComponent {
  @Input() step!: OnboardingStep;
  @Input() initialValue: string | null = null;
  @Output() submit = new EventEmitter<{ textValue: string }>();

  // La lógica de UI/validaciones se implementará más adelante.
}