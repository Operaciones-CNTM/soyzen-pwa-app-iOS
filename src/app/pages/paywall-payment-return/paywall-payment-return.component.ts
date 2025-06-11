import { Component, OnInit } from '@angular/core';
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
  isLoading: boolean = true;
  paymentStatus: 'success' | 'failed' | 'processing' | null = null;
  errorMessage: string = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private _snackBar: MatSnackBar
  ) {}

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
      console.log('Verificando pago con session ID:', sessionId);
      
      // Simular verificación exitosa
      setTimeout(() => {
        this.paymentStatus = 'success';
        this.isLoading = false;
        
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
    this.errorMessage = message;
    this.paymentStatus = 'failed';
    this.isLoading = false;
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
