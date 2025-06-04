import { Component, EventEmitter, Input, OnInit, Output, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface Plan {
  id: string;
  type: string;
  title: string;
  price: number;
  pricePerMonth?: number;
  discount?: string;
  trial?: {
    days: number;
    isFree: boolean;
  };
  isSelected?: boolean;
}

@Component({
  selector: 'app-paywall-plans',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paywall-plans.component.html',
  styleUrls: ['./paywall-plans.component.scss'],
  encapsulation: ViewEncapsulation.Emulated
})
export class PaywallPlansComponent implements OnInit {
  @Input() isMobile: boolean = false;
  @Output() planSelected = new EventEmitter<Plan>();
  
  plans: Plan[] = [
    {
      id: 'monthly',
      type: 'monthly',
      title: 'Plan Mensual',
      price: 4.99,
      trial: {
        days: 7,
        isFree: true
      },
 
    },
    {
      id: 'quarterly',
      type: 'quarterly',
      title: 'Plan Trimestral',
      price: 10.99,
      pricePerMonth: 3.66,
      discount: '26%',
      isSelected: true
    },
    {
      id: 'annual',
      type: 'annual',
      title: 'Plan Anual',
      price: 29.99,
      pricePerMonth: 2.50,
      discount: '49%'
    }
  ];

  constructor() {}

  ngOnInit(): void {}

  selectPlan(plan: Plan): void {
    this.plans.forEach(p => p.isSelected = false);
    plan.isSelected = true;
    this.planSelected.emit(plan);
  }
} 