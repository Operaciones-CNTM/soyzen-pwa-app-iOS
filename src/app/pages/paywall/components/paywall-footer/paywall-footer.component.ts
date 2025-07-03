import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { PaywallStep } from '../../paywall.component';

@Component({
  selector: 'app-paywall-footer',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './paywall-footer.component.html',
  styleUrls: ['./paywall-footer.component.scss']
})
export class PaywallFooterComponent {
  @Input() isMobile: boolean = false;
  @Input() isDisabled: boolean = true;
  @Input() currentStep: PaywallStep = PaywallStep.PAYMENT;
  @Input() buttonText: string = 'Continuar';
  @Input() showPlanInfo: boolean = false;
  @Input() showButton: boolean = true;
  @Input() planTitle: string = 'Plan Anual';
  @Input() planPrice: string = '$59.98';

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
  
  getButtonText(): string {
    // Si se proporciona un texto personalizado, usarlo
    if (this.buttonText !== 'Continuar') {
      return this.buttonText;
    }
    
    // De lo contrario, usar el texto según el paso
    switch (this.currentStep) {
      case PaywallStep.DESCRIPTION:
        return 'Continuar';
      case PaywallStep.PLANS:
        return 'Continuar';
      case PaywallStep.PAYMENT:
        return 'Continuar';
      default:
        return 'Continuar';
    }
  }
} 