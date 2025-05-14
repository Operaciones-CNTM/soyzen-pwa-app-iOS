import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Plan } from '../paywall-plans/paywall-plans.component';
import { PaywallPlansComponent } from '../paywall-plans/paywall-plans.component';

@Component({
  selector: 'app-paywall-plans-modal',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatDialogModule,
    PaywallPlansComponent
  ],
  templateUrl: './paywall-plans-modal.component.html',
  styleUrls: ['./paywall-plans-modal.component.scss']
})
export class PaywallPlansModalComponent implements OnInit {
  private dialogRef = inject(MatDialogRef<PaywallPlansModalComponent>);
  
  isMobile: boolean = false;
  selectedPlan: Plan | null = null;
  
  constructor(@Inject(MAT_DIALOG_DATA) public data: any) {
    // Si ya hay un plan seleccionado, lo usamos
    if (data && data.selectedPlan) {
      this.selectedPlan = data.selectedPlan;
    }
  }
  
  ngOnInit(): void {
    this.detectDevice();
  }
  
  detectDevice() {
    const userAgent = navigator.userAgent;
    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
  }
  
  close() {
    if (this.selectedPlan) {
      this.dialogRef.close(this.selectedPlan);
    } else {
      this.dialogRef.close();
    }
  }
  
  onPlanSelected(plan: Plan) {
    this.selectedPlan = plan;
  }
} 