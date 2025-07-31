import { Component, OnInit, inject, HostListener, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { UtilsService } from '@shared/utils/utils.service';
@Component({
  selector: 'app-paywall-description',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './paywall-description.component.html',
  styleUrls: ['./paywall-description.component.scss']
})
export class PaywallDescriptionComponent implements OnInit {
  private utilsService = inject(UtilsService);
  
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
}
