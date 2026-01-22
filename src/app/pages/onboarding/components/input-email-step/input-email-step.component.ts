import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OnboardingStep } from '../../models/onboarding-step.model';

@Component({
  selector: 'app-input-email-step',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './input-email-step.component.html',
  styleUrl: './input-email-step.component.scss',
})
export class InputEmailStepComponent {
  @Input() step!: OnboardingStep;
  @Input() initialValue: string | null = null;
  @Output() submit = new EventEmitter<{ textValue: string }>();

  // La lógica de validación de email se implementará cuando se agregue la UI.
}