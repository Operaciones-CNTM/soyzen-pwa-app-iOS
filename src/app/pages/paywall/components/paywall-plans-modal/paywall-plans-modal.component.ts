import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Plan } from '../paywall-plans/paywall-plans.component';
import { PaywallPlansComponent } from '../paywall-plans/paywall-plans.component';
import { Router } from '@angular/router';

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
  private router = inject(Router);
  
  isMobile: boolean = false;
  selectedPlan: Plan | null = null;
  isUserLoggedIn: boolean = false;
  
  constructor(@Inject(MAT_DIALOG_DATA) public data: any) {
    // Si ya hay un plan seleccionado, lo usamos
    if (data && data.selectedPlan) {
      this.selectedPlan = data.selectedPlan;
    }
    
    // Verificar si el usuario está logueado
    this.checkLoginStatus();
  }
  
  ngOnInit(): void {
    this.detectDevice();
  }
  
  detectDevice() {
    const userAgent = navigator.userAgent;
    this.isMobile = /Android|iPhone|iPad|Mobile/i.test(userAgent);
  }
  
  checkLoginStatus() {
    // Verificar si existe un token en localStorage
    const token = localStorage.getItem('token');
    this.isUserLoggedIn = !!token;
  }
  
  close() {
    if (this.selectedPlan) {
      // Guardar el plan seleccionado en localStorage
      localStorage.setItem('selectedPlan', JSON.stringify(this.selectedPlan));
      
      // Guardar el método de pago (que debe ser tarjeta en este caso)
      if (this.data && this.data.paymentMethod) {
        localStorage.setItem('selectedPaymentMethod', JSON.stringify(this.data.paymentMethod));
      }
      
      // Cerrar el diálogo sin devolver datos
      this.dialogRef.close(this.selectedPlan);
      
      // Solo navegar al registro si el usuario no está logueado
      if (!this.isUserLoggedIn) {
        // Si no está logueado, navegar a la página de registro
        this.router.navigate(['/paywall-register']);
        console.log('Usuario no logueado, redirigiendo a registro');
      } else {
        // Si el usuario ya está logueado, no hacer nada más
        console.log('Usuario ya logueado, no se requiere registro');
      }
    } else {
      this.dialogRef.close();
    }
  }
  
  onPlanSelected(plan: Plan) {
    this.selectedPlan = plan;
  }
} 