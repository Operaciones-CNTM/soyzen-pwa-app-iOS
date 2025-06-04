import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface Plan {
  id: string;
  type: string;
  title: string;
  price: number;
  pricePerMonth?: number;
  isSelected?: boolean;
  trial?: {
    days: number;
    isFree: boolean;
  };
  discount?: string;
}

@Component({
  selector: 'app-paywall-plans-international',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './paywall-plans-international.component.html',
  styleUrls: ['./paywall-plans-international.component.scss']
})
export class PaywallPlansInternationalComponent implements OnInit {
  @Input() isMobile: boolean = false;
  @Input() plans: Plan[] = [];
  @Output() planSelected = new EventEmitter<Plan>();

  ngOnInit() {
    console.log('plans', this.plans);
    if (!this.plans || this.plans.length === 0) {
      this.plans = [
        // 1. Plan Anual (primero)
        {
          id: 'annual',
          type: 'annual',
          title: 'Plan Anual',
          price: 29.99,
          pricePerMonth: 2.50,
          discount: '49%',
          isSelected: true
        },
        // 2. Plan Trimestral (segundo)
        {
          id: 'quarterly',
          type: 'quarterly',
          title: 'Plan Trimestral',
          price: 10.99,
          pricePerMonth: 3.66,
          discount: '26%'
        },
        // 3. Plan Mensual (tercero)
        {
          id: 'monthly',
          type: 'monthly',
          title: 'Plan Mensual',
          price: 4.99,
          trial: {
            days: 7,
            isFree: true
          }
        }
      ];
    }
  }

  selectPlan(plan: Plan) {
    this.plans.forEach(p => p.isSelected = p.id === plan.id);
    this.planSelected.emit(plan);
  }
} 