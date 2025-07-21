import { Component, inject, ViewEncapsulation, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { HttpClientModule } from '@angular/common/http';
import { AuthService } from '../../shared/services/auth.service';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule, MatSnackBarConfig } from '@angular/material/snack-bar';
import { Observable } from 'rxjs';
import { SubscriptionSource } from '../../shared/enums/subscription-source.enum';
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
  private router = inject(Router);
  isLoading = false;
  phone = signal<string | null>(null);
  isDigitel = false;
  isMovistar = false;
  subscriptionSource: SubscriptionSource | null = null;
  constructor() { }
  
  ngOnInit() {
    // Intentar obtener el subscription_source y otros datos desde la API
    this.intentarObtenerDatosDesdeAPI();

    // Insertar estilo CSS para forzar el snackbar a aparecer en la parte inferior
    this.inyectarCSS();
    
    // Obtener el teléfono del localStorage
    const phoneFromStorage = localStorage.getItem('phone');
    this.phone.set(phoneFromStorage);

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

  async darBaja() {
    console.log('🚀 Iniciando darBaja()');
    console.log('📱 Phone:', this.phone());
    console.log('📡 isDigitel:', this.isDigitel);
    console.log('📶 isMovistar:', this.isMovistar);
    console.log('🔗 subscriptionSource:', this.subscriptionSource);
    console.log('⏳ isLoading:', this.isLoading);
    
    if (this.isLoading) {
      console.log('❌ Ya está en proceso de carga');
      return;
    }
    
    // Si no tenemos subscription_source, intentar obtenerlo desde la API
    if (!this.subscriptionSource) {
      console.log('🔄 No hay subscription_source, intentando obtener desde API...');
      this.isLoading = true;
      
      try {
        await this.obtenerTelefonoYValidar();
        console.log('🔗 subscriptionSource obtenido:', this.subscriptionSource);
      } catch (error) {
        console.log('❌ Error al obtener información del usuario:', error);
        this.isLoading = false;
        this.mostrarError('Error al obtener información del usuario');
        return;
      }
    }
    
    // Validar según subscription_source:
    if (this.subscriptionSource === SubscriptionSource.STRIPE) {
      console.log('✅ Subscription source es STRIPE - Saltando validaciones de telefonía');
      // Para Stripe, no necesitamos validar operador ni teléfono
    } else if (this.subscriptionSource === SubscriptionSource.OPERADORA) { 
      console.log('🔍 Subscription source es OPERADORA - Validando telefonía...');
      
      // Para operadora, necesitamos obtener el teléfono si no lo tenemos
      if (!this.phone()) {
        console.log('📞 No hay teléfono, intentando obtener desde API...');
        if (!this.isLoading) {
          this.isLoading = true;
        }
        
        try {
          await this.obtenerTelefonoYValidar();
          console.log('📱 Teléfono obtenido:', this.phone());
        } catch (error) {
          console.log('❌ Error al obtener teléfono:', error);
          this.isLoading = false;
          this.mostrarError('Error al obtener información del teléfono');
          return;
        }
      }
      
      // Validar que es Digitel o Movistar para operadora
      if (!this.isDigitel && !this.isMovistar) {
        console.log('❌ No es Digitel ni Movistar para subscription_source operadora');
        this.isLoading = false;
        this.mostrarError('Este servicio solo está disponible para Digitel y Movistar');
        return;
      }
      
      console.log('✅ Operador validado para operadora:', this.isDigitel ? 'Digitel' : 'Movistar');
    } else {
      // Sin subscription_source válido, usar lógica legacy
      console.log('⚠️ Sin subscription_source válido, usando validación legacy...');
      
      if (!this.phone()) {
        console.log('📞 No hay teléfono, intentando obtener desde API...');
        if (!this.isLoading) {
          this.isLoading = true;
        }
        
        try {
          await this.obtenerTelefonoYValidar();
          console.log('📱 Teléfono obtenido:', this.phone());
        } catch (error) {
          console.log('❌ Error al obtener teléfono:', error);
          this.isLoading = false;
          this.mostrarError('Error al obtener información del usuario');
          return;
        }
      }
      
      // Validar que es Digitel o Movistar
      if (!this.isDigitel && !this.isMovistar) {
        console.log('❌ No es Digitel ni Movistar');
        this.isLoading = false;
        this.mostrarError('Este servicio solo está disponible para Digitel y Movistar');
        return;
      }
      
      console.log('✅ Operador validado:', this.isDigitel ? 'Digitel' : 'Movistar');
    }
    
    console.log('✅ Validaciones completadas, iniciando proceso de cancelación...');
    if (!this.isLoading) {
      this.isLoading = true;
    }
    
    // Verificamos si existe un token de autenticación
    const token = localStorage.getItem('token');
    if (!token) {
      console.log('❌ No hay token de autenticación');
      this.isLoading = false;
      return;
    }
    
    // Obtenemos el userId del localStorage
    const userId = localStorage.getItem('userId');
    if (!userId) {
      console.log('❌ No hay userId');
      this.isLoading = false;
      return;
    }

    console.log('🔑 Token y userId encontrados');
    console.log('📞 Llamando al servicio getCancelar()...');

    // Utilizamos el método del servicio auth original
    const cancelacion = await this.authService.getCancelar();
    console.log('📋 Respuesta del servicio:', cancelacion);
    
    if (cancelacion) {
      console.log('✅ Servicio devolvió observable, suscribiéndose...');
      // Nos suscribimos para saber cuando termina y mostrar mensajes adicionales
      cancelacion.subscribe({
        next: () => {
          console.log('✅ Cancelación exitosa');
          // Mostrar snackbar de cancelación exitosa
          this.mostrarExito('Tu suscripción ha sido cancelada');
          
          // Esperamos un momento antes de cambiar el estado de loading y redirigir
          setTimeout(() => {
            this.isLoading = false;
            this.router.navigate(['/home']);
          }, 2000);
        },
        error: (error) => {
          console.error('❌ Error en cancelación:', error);
          this.mostrarError('Error al cancelar la suscripción');
          this.isLoading = false;
        }
      });
    } else {
      // Si no hay suscripción, terminamos el loading
      console.log('❌ El servicio no devolvió observable');
      this.isLoading = false;
    }
  }

  // Método para obtener teléfono de manera síncrona usando Promise
  private obtenerTelefonoYValidar(): Promise<void> {
    return new Promise((resolve, reject) => {
      const userId = localStorage.getItem('userId');
      const token = localStorage.getItem('token');
      
      if (!userId || !token) {
        reject('No hay userId o token');
        return;
      }

      console.log('🔄 Obteniendo información del usuario desde la API...');
      
      const userObservable = this.authService.getUser();
      if (userObservable) {
        userObservable.subscribe({
          next: (userData) => {
            console.log('📋 Datos del usuario obtenidos:', userData);
            
            // Verificar subscription_source
            if (userData && userData.subscription_source) {
              this.subscriptionSource = userData.subscription_source;
              console.log('🔗 subscription_source encontrado:', userData.subscription_source);
            }
            
            if (userData && userData.phone) {
              console.log('📱 Teléfono encontrado:', userData.phone);
              
              // Guardar el teléfono en localStorage y en el signal
              localStorage.setItem('phone', userData.phone);
              this.phone.set(userData.phone);
              
              // Solo establecer flags de operadora si subscription_source NO es 'stripe'
              if (this.subscriptionSource !== SubscriptionSource.STRIPE) {
                console.log('🔍 Validando operador porque subscription_source no es stripe...');
                // Verificar si es Digitel o Movistar
                if (userData.phone.startsWith('58412') || userData.phone.startsWith('58422')) {
                  this.isDigitel = true;
                  this.isMovistar = false;
                  console.log('✅ Identificado como Digitel');
                } else if (userData.phone.startsWith('58414') || userData.phone.startsWith('58424')) {
                  this.isDigitel = false;
                  this.isMovistar = true;
                  console.log('✅ Identificado como Movistar');
                } else {
                  this.isDigitel = false;
                  this.isMovistar = false;
                  console.log('⚠️ Teléfono no es Digitel ni Movistar');
                }
              } else {
                console.log('💳 Subscription source es STRIPE - No se establecen flags de operadora');
                this.isDigitel = false;
                this.isMovistar = false;
              }
              
              resolve();
            } else if (this.subscriptionSource === SubscriptionSource.STRIPE) {
              console.log('✅ No hay teléfono pero tiene subscriptionSource = stripe');
              resolve();
            } else {
              console.log('❌ No se encontró teléfono y subscriptionSource no es stripe');
              reject('No se encontró teléfono y subscriptionSource no es stripe');
            }
          },
          error: (error) => {
            console.error('❌ Error al obtener datos del usuario:', error);
            reject(error);
          }
        });
      } else {
        reject('No se pudo obtener observable del servicio');
      }
    });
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

  // Método para intentar obtener el teléfono y subscription_source desde la API
  private intentarObtenerDatosDesdeAPI() {
    const userId = localStorage.getItem('userId');
    const token = localStorage.getItem('token');
    
    if (!userId || !token) {
      return;
    }

    console.log('🔄 Intentando obtener teléfono y subscription_source desde la API...');
    
    // Usar el método getUser del servicio de autenticación
    const userObservable = this.authService.getUser();
    if (userObservable) {
      userObservable.subscribe({
        next: (userData) => {
          console.log('📋 Datos del usuario obtenidos:', userData);
          
          // Verificar subscription_source
          if (userData && userData.subscription_source) {
            this.subscriptionSource = userData.subscription_source;
            console.log('🔗 subscription_source encontrado:', userData.subscription_source);
          }
          if (userData && userData.subscription_source === SubscriptionSource.STRIPE) {
            this.isDigitel = false;
            this.isMovistar = false;
          }else if (userData && userData.phone) {
            // Guardar el teléfono en localStorage y en el signal
            localStorage.setItem('phone', userData.phone);
            this.phone.set(userData.phone);
            
            // Solo establecer flags de operadora si subscription_source NO es 'stripe'
            if (this.subscriptionSource !== SubscriptionSource.STRIPE) {
              console.log('🔍 Validando operador porque subscription_source no es stripe...');
              // Verificar si es Digitel o Movistar
              if (userData.phone.startsWith('58412') || userData.phone.startsWith('58422')) {
                this.isDigitel = true;
                this.isMovistar = false;
                console.log('✅ Identificado como Digitel');
              } else if (userData.phone.startsWith('58414') || userData.phone.startsWith('58424')) {
                this.isDigitel = false;
                this.isMovistar = true;
                console.log('✅ Identificado como Movistar');
              } else {
                this.isDigitel = false;
                this.isMovistar = false;
                console.log('⚠️ Teléfono no es Digitel ni Movistar');
              }
            } else {
              console.log('💳 Subscription source es STRIPE - No se establecen flags de operadora');
              this.isDigitel = false;
              this.isMovistar = false;
            }
          } else {
            console.log('❌ No se encontró teléfono');
            this.isDigitel = false;
            this.isMovistar = false;
          }
        },
        error: (error) => {
          console.error('❌ Error al obtener datos del usuario:', error);
        }
      });
    }
  }
} 
