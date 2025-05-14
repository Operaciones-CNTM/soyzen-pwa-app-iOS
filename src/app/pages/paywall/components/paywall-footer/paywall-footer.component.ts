import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaywallStep } from '../../paywall.component';
@Component({
  selector: 'app-paywall-footer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paywall-footer.component.html',
  styleUrls: ['./paywall-footer.component.scss']
})
export class PaywallFooterComponent {
  @Input() isMobile: boolean = false;
  @Input() isDisabled: boolean = true;
  @Input() currentStep: PaywallStep = PaywallStep.PAYMENT;
  @Output() continue = new EventEmitter<void>();
  @Output() termsClick = new EventEmitter<void>();

  paywallStep = PaywallStep;
  
  onContinue(): void {
    if (!this.isDisabled) {
      this.continue.emit();
    }
  }
  
  onTermsClick(): void {
    this.termsClick.emit();
  }
} 