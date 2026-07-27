import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BpOperatorId } from '../paywall-bp-landing/paywall-bp-landing.component';

@Component({
  selector: 'app-paywall-operator-select',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paywall-operator-select.component.html',
  styleUrl: './paywall-operator-select.component.scss',
})
export class PaywallOperatorSelectComponent {
  readonly selected = input<BpOperatorId | null>(null);
  readonly changed = output<BpOperatorId>();

  readonly operators = [
    {
      id: 'movistar' as const,
      label: 'Suscribirse con Movistar',
      logo: '/assets/images/paywall-bp/logo-movistar.png',
    },
    {
      id: 'digitel' as const,
      label: 'Suscribirse con Digitel',
      logo: '/assets/images/paywall-bp/logo-digitel.png',
    },
  ];

  selectOperator(operatorId: BpOperatorId): void {
    this.changed.emit(operatorId);
  }
}
