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
  selector: 'app-paywall-payment',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './paywall-payment.component.html',
  styleUrls: ['./paywall-payment.component.scss']
})
export class PaywallPaymentComponent {
  @Input() isMobile: boolean = false;
  @Input() paymentMethods: PaymentMethod[] = [];
  @Input() useGrayBackground: boolean = false;
  @Input() customSectionWidth: boolean = false;
  @Output() methodSelected = new EventEmitter<PaymentMethod>();
  
  selectedMethodId: string = '';
  
  constructor(private router: Router) {}
  
  get containerStyle() {
    return {
      'background-color': this.useGrayBackground ? '#f3f4f5' : 'white'
    };
  }
  
  get paymentSectionStyle() {
    if (this.customSectionWidth) {
      return {
        'width': '560px',
        'max-width': '100%',
        'margin-left': 'auto',
        'margin-right': 'auto'
      };
    }
    return {};
  }
  
  get mobileOperators(): PaymentMethod[] {
    return this.paymentMethods.filter(method => method.type === 'mobile');
  }
  
  get cardMethods(): PaymentMethod[] {
    return this.paymentMethods.filter(method => method.type === 'card');
  }
  
  selectMethod(method: PaymentMethod): void {
    this.selectedMethodId = method.id;
    this.methodSelected.emit(method);
  }
} 