import { Component, input, output, signal, inject, OnInit, HostListener, OnChanges, SimpleChanges } from '@angular/core';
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
export class PaywallPaymentComponent implements OnInit, OnChanges {
  private utilsService = inject(UtilsService);
  
  paymentMethods = input<PaymentMethod[]>([]);
  useGrayBackground = input<boolean>(false);
  customSectionWidth = input<boolean>(false);
  showHeaderDescription = input<boolean>(true);
  useInternationalCardSize = input<boolean>(false);
  autoSelectFirstMethod = input<boolean>(false);
  methodSelected = output<PaymentMethod>();
  
  selectedMethodId = signal('');
  isMobile = signal(false);
  
  ngOnInit() {
    this.updateDeviceInfo();
    this.applyAutoSelection();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['paymentMethods'] || changes['autoSelectFirstMethod']) {
      this.applyAutoSelection();
    }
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

  private applyAutoSelection(): void {
    if (!this.autoSelectFirstMethod()) {
      return;
    }

    if (this.selectedMethodId()) {
      return;
    }

    const firstMethod = this.paymentMethods()?.[0];
    if (!firstMethod) {
      return;
    }

    this.selectedMethodId.set(firstMethod.id);
    this.methodSelected.emit(firstMethod);
  }
} 