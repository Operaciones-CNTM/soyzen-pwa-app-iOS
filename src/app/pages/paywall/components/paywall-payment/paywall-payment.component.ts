import { Component, input, output, signal, inject, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UtilsService } from '@shared/utils/utils.service';

type HtmlIdPaymentMethod = 'suscripcion-movistar' | 'suscripcion-digitel' | 'suscripcion-tarjeta' | 'suscripcion-bitel';

export interface PaymentMethod {
  id: string;
  name: string;
  type: 'mobile' | 'card';
  logo: string;
  htmlId: HtmlIdPaymentMethod;
  url: string;
  logoOperator: string;
  countryCode: string;
  phoneCountryCode: string;
}

@Component({
  selector: 'app-paywall-payment',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './paywall-payment.component.html',
  styleUrls: ['./paywall-payment.component.scss']
})
export class PaywallPaymentComponent implements OnInit {
  private utilsService = inject(UtilsService);
  
  paymentMethods = input<PaymentMethod[]>([]);
  useGrayBackground = input<boolean>(false);
  customSectionWidth = input<boolean>(false);
  methodSelected = output<PaymentMethod>();
  
  selectedMethodId = signal('');
  isMobile = signal(false);
  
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
  
  get containerStyle() {
    return {
      'background-color': this.useGrayBackground() ? '#f3f4f5' : 'white'
    };
  }
  
  get paymentSectionStyle() {
    if (this.customSectionWidth()) {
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
    return this.paymentMethods().filter(method => method.type === 'mobile');
  }
  
  get cardMethods(): PaymentMethod[] {
    return this.paymentMethods().filter(method => method.type === 'card');
  }
  
  selectMethod(method: PaymentMethod): void {
    this.selectedMethodId.set(method.id);
    this.methodSelected.emit(method);
  }
} 