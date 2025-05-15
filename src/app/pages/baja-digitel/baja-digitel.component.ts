import { Component, inject, ViewEncapsulation, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HttpClientModule } from '@angular/common/http';
import { AuthService } from '../../shared/services/auth.service';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule, MatSnackBarConfig } from '@angular/material/snack-bar';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-baja-digitel',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, HttpClientModule, MatProgressSpinnerModule, MatSnackBarModule],
  templateUrl: './baja-digitel.component.html',
  styleUrls: ['./baja-digitel.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class BajaDigitelComponent implements OnInit {
  private authService = inject(AuthService);
  private snackBar = inject(MatSnackBar);
  isLoading = false;
  phone = signal<string | null>(null);
  isDigitel = false;
  constructor() { }
  
  ngOnInit() {
    // Insertar estilo CSS para forzar el snackbar a aparecer en la parte inferior
    this.inyectarCSS();
    this.phone.set(localStorage.getItem('phone'));
    //verificar si el telefono es de digitel
    if (this.phone()?.startsWith('58412') || this.phone()?.startsWith('58422')) {
      this.isDigitel = true;
    }
  }
  
  // Método simple para inyectar CSS directamente en el head
  private inyectarCSS() {
    const style = document.createElement('style');
    style.textContent = `
      /* Estilos para los snackbars */
      .mat-mdc-snack-bar-container {
        position: fixed !important;
        bottom: 20px !important;
        left: 50% !important;
        right: auto !important;
        transform: translateX(-50%) !important;
        width: auto !important;
        min-width: 250px !important;
        max-width: 90% !important;
      }
      
      .baja-digitel-success-snackbar .mdc-snackbar__surface {
        background-color: #24604A !important;
      }
      
      .baja-digitel-error-snackbar .mdc-snackbar__surface {
        background-color: #F44336 !important;
      }
      
      .mat-mdc-snack-bar-container .mdc-snackbar__surface {
        padding: 14px 20px !important;
        border-radius: 8px !important;
      }
      
      .mat-mdc-snack-bar-container .mat-mdc-snack-bar-label {
        color: white !important;
        text-align: center !important;
        padding: 0 !important;
        font-weight: 500 !important;
      }
    `;
    document.head.appendChild(style);
  }

  darBaja() {
    if (this.isLoading) return;
    
    this.isLoading = true;
    
    // Verificamos si existe un token de autenticación
    const token = localStorage.getItem('token');
    if (!token) {
      this.isLoading = false;
      this.mostrarError('No se encontró token de autenticación');
      return;
    }
    
    // Obtenemos el userId del localStorage
    const userId = localStorage.getItem('userId');
    if (!userId) {
      this.isLoading = false;
      this.mostrarError('No se encontró ID de usuario');
      return;
    }

    // Utilizamos el método del servicio auth original
    const cancelacion = this.authService.getCancelar();
    if (cancelacion) {
      // Nos suscribimos para saber cuando termina y mostrar mensajes adicionales
      cancelacion.subscribe({
        next: () => {
          // Mostrar snackbar de cancelación exitosa
          this.mostrarExito('Tu suscripción ha sido cancelada');
          
          // Esperamos un momento antes de cambiar el estado de loading
          setTimeout(() => {
            this.isLoading = false;
          }, 2000);
        },
        error: (error) => {
          this.isLoading = false;
        }
      });
    } else {
      // Si no hay suscripción, terminamos el loading
      this.isLoading = false;
    }
  }

  // Métodos para mostrar los snackbars - versión simplificada
  mostrarExito(mensaje: string) {
    const config: MatSnackBarConfig = {
      duration: 5000,
      panelClass: ['baja-digitel-success-snackbar'],
      verticalPosition: 'bottom',
      horizontalPosition: 'center'
    };
    this.snackBar.open(mensaje, '', config);
  }

  mostrarError(mensaje: string) {
    const config: MatSnackBarConfig = {
      duration: 5000,
      panelClass: ['baja-digitel-error-snackbar'],
      verticalPosition: 'bottom',
      horizontalPosition: 'center'
    };
    this.snackBar.open(mensaje, '', config);
  }
} 