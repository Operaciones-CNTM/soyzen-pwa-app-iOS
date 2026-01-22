import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OnboardingCompleteResponse } from '../../models/onboarding-step.model';

@Component({
  selector: 'app-conclusion-step',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './conclusion-step.component.html',
  styleUrl: './conclusion-step.component.scss',
})
export class ConclusionStepComponent {
  @Input() summary: OnboardingCompleteResponse | null = null;
  @Output() startTrial = new EventEmitter<void>();
  @Output() goHome = new EventEmitter<void>();
}