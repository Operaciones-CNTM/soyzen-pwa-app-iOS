import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LayoutStepComponent } from './components/layout-step/layout-step.component';
import { OnboardingStateService } from './services/onboarding-state.service';
import { OnboardingApiService } from './services/onboarding-api.service';

@Component({
  selector: 'app-onboarding-page',
  standalone: true,
  imports: [CommonModule, LayoutStepComponent],
  templateUrl: './onboarding.page.html',
  styleUrl: './onboarding.page.scss',
})
export class OnboardingPageComponent implements OnInit {
  constructor(
    private readonly onboardingState: OnboardingStateService,
    private readonly onboardingApi: OnboardingApiService,
  ) {}

  ngOnInit(): void {
    // TODO: conectar aquí el flujo de inicio y carga de pasos del onboarding.
    // La idea es que este componente actúe como contenedor del wizard
    // y delegue el renderizado del step actual a los componentes de templates.
  }
}