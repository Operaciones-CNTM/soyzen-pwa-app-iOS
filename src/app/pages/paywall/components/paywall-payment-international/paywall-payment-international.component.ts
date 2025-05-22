import { Component, Input, Output, EventEmitter } from '@angular/core';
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
  @Input() isMobile: boolean = false;
  @Input() paymentMethods: PaymentMethod[] = [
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
  ];
  @Output() methodSelected = new EventEmitter<PaymentMethod>();
  
  selectedMethodId: string = '';
  
  constructor(private router: Router) {}
  
  selectMethod(method: PaymentMethod): void {
    this.selectedMethodId = method.id;
    this.methodSelected.emit(method);
  }
}
