import { Component, input, output, OnInit, inject, HostListener, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { UtilsService } from '@shared/utils/utils.service';
import { PaywallStep } from '../../paywall.component';

@Component({
  selector: 'app-paywall-footer',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './paywall-footer.component.html',
  styleUrls: ['./paywall-footer.component.scss']
})
export class PaywallFooterComponent implements OnInit {
  private utilsService = inject(UtilsService);
  
  isMobile = signal(false);
  isDisabled = input<boolean>(true);
  currentStep = input<PaywallStep>(PaywallStep.PAYMENT);
  buttonText = input<string>('Continuar');
  showPlanInfo = input<boolean>(false);
  showButton = input<boolean>(true);
  planTitle = input<string>('Plan Anual');
  planPrice = input<string>('$59.98');

  continue = output<void>();
  termsClick = output<void>();

  paywallStep = PaywallStep;
  
  ngOnInit() {
    this.updateDeviceInfo();
  }
  
  @HostListener('window:resize', ['$event'])
  onResize() {
    this.updateDeviceInfo();
  }
  
  private updateDeviceInfo() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }
  
  onContinue(): void {
    if (!this.isDisabled()) {
      this.continue.emit();
    }
  }
  
  onTermsClick(): void {
    this.termsClick.emit();
  }
  
  getButtonText(): string {
    // Si se proporciona un texto personalizado, usarlo
    if (this.buttonText() !== 'Continuar') {
      return this.buttonText();
    }
    
    // De lo contrario, usar el texto según el paso
    switch (this.currentStep()) {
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