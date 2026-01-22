import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OnboardingStep } from '../../models/onboarding-step.model';

@Component({
  selector: 'app-info-input-email-step',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './info-input-email-step.component.html',
  styleUrl: './info-input-email-step.component.scss',
})
export class InfoInputEmailStepComponent {
  @Input() step!: OnboardingStep;
  @Input() initialValue: string | null = null;
  @Output() submit = new EventEmitter<{ textValue: string }>();
}