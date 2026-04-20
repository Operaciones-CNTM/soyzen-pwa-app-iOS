import {
  Component,
  OnInit,
  inject,
  HostListener,
  signal,
  Input,
  output,
} from "@angular/core";
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { UtilsService } from '@shared/utils/utils.service';
import { ConfigGlobalDto } from "@shared/interfaces/config-global.interface";
@Component({
  selector: 'app-paywall-description',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './paywall-description.component.html',
  styleUrls: ['./paywall-description.component.scss']
})
export class PaywallDescriptionComponent implements OnInit {
  private utilsService = inject(UtilsService);

  @Input() tryAndBuy: ConfigGlobalDto | undefined | null = null;
  howItWorksClick = output<void>();

  isMobile = signal(false);

  get shouldShowTrialDays(): boolean {
    return !!this.tryAndBuy?.active && Number(this.tryAndBuy?.days) > 0;
  }

  get trialDays(): number {
    return Number(this.tryAndBuy?.days) || 0;
  }

  get shouldShowHowItWorks(): boolean {
    return !!this.tryAndBuy?.active;
  }

  ngOnInit() {
    this.updateDeviceInfo();
  }

  @HostListener('window:resize', ['$event'])
  onResize() {
    this.updateDeviceInfo();
  }

  onHowItWorksClick() {
    this.howItWorksClick.emit();
  }

  private updateDeviceInfo() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }
}
