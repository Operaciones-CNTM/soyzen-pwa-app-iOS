import { Component, OnInit, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '@shared/services/auth.service';

@Component({
  selector: 'app-paywall-payment-return',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatSnackBarModule
  ],
  templateUrl: './paywall-payment-return.component.html',
  styleUrls: ['./paywall-payment-return.component.scss']
})
export class PaywallPaymentReturnComponent implements OnInit {
  isLoading = signal(true);
  paymentStatus = signal<'success' | 'failed' | 'processing' | null>(null);
  errorMessage = signal('');

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);
  private _snackBar = inject(MatSnackBar);

  async ngOnInit() {
    const sessionId = this.route.snapshot.queryParams['session_id'];
    
    if (sessionId) {
      await this.verifyPayment(sessionId);
    } else {
      this.handleError('No se encontró información de la sesión de pago.');
    }
  }

  private async verifyPayment(sessionId: string) {
    try {
      // Aquí podrías agregar un método en AuthService para verificar el pago
      // Por ahora simulamos la verificación
      
      // Simular verificación exitosa
      setTimeout(() => {
        this.paymentStatus.set('success');
        this.isLoading.set(false);
        
        // Limpiar datos de checkout
        localStorage.removeItem('stripeCheckoutData');
        
        // Mostrar mensaje de éxito
        this.showSnackBar('¡Pago procesado exitosamente!', 'snack-green');
        
        // Redirigir después de unos segundos
        setTimeout(() => {
          this.router.navigate(['/premium/subscription-success']);
        }, 3000);
      }, 2000);
      
    } catch (error) {
      console.error('Error verificando el pago:', error);
      this.handleError('Error al verificar el estado del pago.');
    }
  }

  private handleError(message: string) {
    this.errorMessage.set(message);
    this.paymentStatus.set('failed');
    this.isLoading.set(false);
    this.showSnackBar(message, 'snack-red');
  }

  showSnackBar(message: string, panelClass: string) {
    this._snackBar.open(message, 'Cerrar', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: [panelClass]
    });
  }

  onRetry() {
    this.router.navigate(['/paywall']);
  }

  onGoHome() {
    this.router.navigate(['/home']);
  }
}
