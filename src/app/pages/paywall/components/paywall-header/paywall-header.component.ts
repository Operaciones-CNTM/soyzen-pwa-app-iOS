import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-paywall-header',
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterModule],
  templateUrl: './paywall-header.component.html',
  styleUrls: ['./paywall-header.component.scss']
})
export class PaywallHeaderComponent {
  @Input() isMobile: boolean = false;
  @Input() showBackButton: boolean = false;
  @Input() isPaywall: boolean = true;
  @Output() close = new EventEmitter<void>();
  @Output() back = new EventEmitter<void>();

  constructor(private router: Router) {}

  onClose(): void {
    this.router.navigate(['/']);
    this.close.emit();
  }
  
  onBack(): void {
    this.back.emit();
  }
} 