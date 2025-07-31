import { Component, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

export interface PaymentMethod {
  id: string;
  name: string;
  type: 'mobile' | 'card';
  logo: string;
}

@Component({
  selector: 'app-paywall-payment-international',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './paywall-payment-international.component.html',
  styleUrls: ['./paywall-payment-international.component.scss']
})
export class PaywallPaymentInternationalComponent {
  paymentMethods = input<PaymentMethod[]>([
    {
      id: 'card',
      name: 'Tarjeta Internacional',
      type: 'card',
      logo: 'assets/images/logos-tdc.svg'
    },
    {
      id: 'paypal',
      name: 'PayPal',
      type: 'card',
      logo: 'assets/images/logo-paypal.svg'
    }
  ]);
  methodSelected = output<PaymentMethod>();
  
  selectedMethodId = signal('');
  
  constructor(private router: Router) {}
  
  selectMethod(method: PaymentMethod): void {
    this.selectedMethodId.set(method.id);
    this.methodSelected.emit(method);
  }
}
