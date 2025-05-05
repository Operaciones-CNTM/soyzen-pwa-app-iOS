import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-subscription-success',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatIconModule
  ],
  templateUrl: './subscription-success.component.html',
  styleUrls: ['./subscription-success.component.scss', './subscription-success-mobile.component.scss']
})
export default class SubscriptionSuccessComponent {
  constructor() {
    // Puedes agregar inicialización aquí si es necesario
  }
} 