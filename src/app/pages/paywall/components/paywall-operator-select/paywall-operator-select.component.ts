import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import {
  PAYMENT_DIGITEL,
  PAYMENT_MOVISTAR,
} from '@shared/constants/paywall.const';
import { BpOperatorId } from '../paywall-bp-landing/paywall-bp-landing.component';

@Component({
  selector: 'app-paywall-operator-select',
  standalone: true,
  imports: [CommonModule, MatIconModule],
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
      logo: PAYMENT_MOVISTAR.logoOperator,
    },
    {
      id: 'digitel' as const,
      label: 'Suscribirse con Digitel',
      logo: PAYMENT_DIGITEL.logoOperator,
    },
  ];

  selectOperator(operatorId: BpOperatorId): void {
    this.changed.emit(operatorId);
  }
}
