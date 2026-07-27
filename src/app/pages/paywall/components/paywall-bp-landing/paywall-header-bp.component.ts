import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-paywall-header-bp',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './paywall-header-bp.component.html',
  styleUrl: './paywall-header-bp.component.scss',
})
export class PaywallHeaderBpComponent {}
