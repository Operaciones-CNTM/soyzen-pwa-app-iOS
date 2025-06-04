import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
@Component({
  selector: 'app-paywall-description',
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: './paywall-description.component.html',
  styleUrls: ['./paywall-description.component.scss']
})
export class PaywallDescriptionComponent {
  @Input() isMobile: boolean = false;
} 