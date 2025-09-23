import { Component, OnInit, OnDestroy, signal, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { PaywallHeaderComponent } from '../paywall/components/paywall-header/paywall-header.component';
import { PaywallFooterComponent } from '../paywall/components/paywall-footer/paywall-footer.component';
import { ModalService } from '@shared/services/modal.service';
import { UtilsService } from '@shared/utils/utils.service';
import { ClickTrackingService } from '@shared/services/click-tracking.service';
import { environment } from '../../../environments/environment';

declare var Stripe: any;

interface StripeCheckoutData {
  success: boolean;
  client_secret: string;
  session_id: string;
  embedded_html: string;
  checkout_url: string;
  product_info: {
    name: string;
    description: string;
    amount: number;
    currency: string;
    recurring: {
      interval: string;
      interval_count: number;
      meter: any;
      trial_period_days: any;
      usage_type: string;
    };
  };
}

@Component({
  selector: 'app-paywall-pay-stripe',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatSnackBarModule,
    PaywallHeaderComponent,
    PaywallFooterComponent
  ],
  templateUrl: './paywall-pay-stripe.component.html',
  styleUrls: ['./paywall-pay-stripe.component.scss']
})
export class PaywallPayStripeComponent implements OnInit, OnDestroy {
  
  // Clave pública de Stripe - Cambiar por la tuya real
  private readonly STRIPE_PUBLIC_KEY = environment.STRIPE_PUBLISHABLE_KEY;
  
  // Signals para estado reactivo
  isMobile = signal(false);
  isLoading = signal(true);
  checkoutReady = signal(false);
  errorMessage = signal('');
  
  stripeCheckoutData = signal<StripeCheckoutData | null>(null);
  productInfo = signal<any>(null);

  // Variables para rastrear instancias de Stripe
  private stripeInstance: any = null;
  private checkoutInstance: any = null;

  // Servicios inyectados
  private router = inject(Router);
  private activatedRoute = inject(ActivatedRoute);
  private _snackBar = inject(MatSnackBar);
  private modalService = inject(ModalService);
  private utilsService = inject(UtilsService);
  private clickTrackingService = inject(ClickTrackingService);

  ngOnInit() {
    // Capturar click_id de los query parameters si existe
    console.log('💳 PaywallPayStripeComponent: Iniciando...');
    this.activatedRoute.queryParams.subscribe(params => {
      console.log('💳 PaywallPayStripeComponent: Query params recibidos:', params);
      this.clickTrackingService.captureClickIdFromUrl(params);
    });
    
    // CONFIRMAR click_id para pago con Stripe - Este es el momento donde el usuario se compromete a pagar
    console.log('💳 PaywallPayStripeComponent: Confirmando click_id...');
    this.clickTrackingService.confirmStripePayment();
    
    this.updateDeviceInfo();
    this.loadStripeCheckoutData();
  }
  
  @HostListener('window:resize', ['$event'])
  onResize() {
    this.updateDeviceInfo();
  }
  
  private updateDeviceInfo() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }

  ngOnDestroy() {
    // Destruir instancia de checkout si existe
    if (this.checkoutInstance) {
      try {
        this.checkoutInstance.destroy();
      } catch (error) {
        console.error('Error al destruir checkout:', error);
      }
      this.checkoutInstance = null;
    }
    
    // Limpiar variables de Stripe
    this.stripeInstance = null;
    
    // Limpiar contenedor DOM si todavía existe
    const checkoutElement = document.getElementById('checkout');
    if (checkoutElement) {
      checkoutElement.innerHTML = '';
    }
  }


  loadStripeCheckoutData() {
    const storedData = localStorage.getItem('stripeCheckoutData');
    
    if (!storedData) {
      this.errorMessage.set('No se encontraron datos de pago. Por favor, intente nuevamente.');
      this.isLoading.set(false);
      return;
    }

    try {
      const parsedData = JSON.parse(storedData);
      this.stripeCheckoutData.set(parsedData);
      this.productInfo.set(parsedData?.product_info);
      
      // Validaciones adicionales
      this.validateStripeData();
      
      if (parsedData?.success) {
        // Pequeño delay para asegurar que el DOM esté listo
        setTimeout(() => this.initializeCheckout(), 100);
      } else {
        console.error('Datos de Stripe inválidos - success: false');
        this.errorMessage.set('Error en los datos de pago. Por favor, intente nuevamente.');
        this.isLoading.set(false);
      }
    } catch (error) {
      console.error('Error parsing checkout data:', error);
      this.errorMessage.set('Error al procesar los datos de pago.');
      this.isLoading.set(false);
    }
  }

  private validateStripeData() {
    const checkoutData = this.stripeCheckoutData();
    if (!checkoutData) {
      throw new Error('No hay datos de Stripe');
    }
    
    // Verificar client_secret
    if (!checkoutData.client_secret) {
      console.error('Falta client_secret');
      throw new Error('Falta client_secret');
    }
    
    // Decodificar el client_secret si viene URL encoded
    const originalClientSecret = checkoutData.client_secret;
    const decodedClientSecret = this.decodeClientSecret(originalClientSecret);
    
    // Actualizar el signal con el client_secret decodificado
    this.stripeCheckoutData.set({
      ...checkoutData,
      client_secret: decodedClientSecret
    });
    
    if (!decodedClientSecret.startsWith('cs_')) {
      console.error('Client secret inválido:', decodedClientSecret);
      throw new Error('Client secret con formato inválido');
    }
    
    // Verificar product_info
    if (!checkoutData.product_info) {
      console.warn('Falta información del producto');
    }
  }

  private decodeClientSecret(clientSecret: string): string {
    try {
      // Decodificar URL encoding
      const decoded = decodeURIComponent(clientSecret);
      return decoded;
    } catch (error) {
      console.error('Error decodificando client secret, usando original:', error);
      return clientSecret;
    }
  }

  // Función async para inicializar Stripe checkout (como en tu HTML funcional)
  async initializeCheckout() {
    const checkoutElement = document.getElementById('checkout');
    const checkoutData = this.stripeCheckoutData();
    
    if (!checkoutData?.client_secret) {
      this.errorMessage.set('No se pudo obtener la información de pago.');
      this.isLoading.set(false);
      return;
    }

    try {
      // Verificar si Stripe está disponible con un mecanismo de retry
      await this.waitForStripe();
      
      // Limpiar instancia anterior si existe
      if (this.checkoutInstance) {
        try {
          this.checkoutInstance.destroy();
        } catch (error) {
          console.error('Error al destruir checkout anterior:', error);
        }
        this.checkoutInstance = null;
      }
      
      // Asegurar que el contenedor esté completamente vacío
      if (checkoutElement) {
        checkoutElement.innerHTML = '';
      }
      
      // Crear nueva instancia de Stripe si no existe o usar la existente
      if (!this.stripeInstance) {
        this.stripeInstance = Stripe(this.STRIPE_PUBLIC_KEY);
      }
      
      // Crear nueva instancia de checkout
      this.checkoutInstance = await this.stripeInstance.initEmbeddedCheckout({
        clientSecret: checkoutData.client_secret
      });
      
      // Ocultar mensaje de carga y mostrar checkout
      this.isLoading.set(false);
      this.checkoutReady.set(true);
      
      // Pequeño delay para asegurar que Angular actualice el DOM
      setTimeout(() => {
        const updatedCheckoutElement = document.getElementById('checkout');
        if (updatedCheckoutElement && this.checkoutInstance) {
          // Montar el checkout en el contenedor vacío
          this.checkoutInstance.mount('#checkout');
        } else {
          console.error('No se encontró el elemento checkout después de la actualización');
          this.errorMessage.set('Error al cargar el contenedor de pago.');
        }
      }, 100);
      
    } catch (error: any) {
      console.error('Error al inicializar Stripe checkout:', error);

      // Ocultar mensaje de carga
      this.isLoading.set(false);
      
      // Mostrar error específico para múltiples instancias
      if (error.message && error.message.includes('multiple Embedded Checkout')) {
        this.errorMessage.set('Error de configuración de pago. Por favor, refresque la página e intente nuevamente.');
      } else {
        this.errorMessage.set(error.message || 'Error al cargar el sistema de pagos. Intente refrescar la página.');
      }
    }
  }

  // Función auxiliar para cargar y esperar Stripe.js
  private async waitForStripe(): Promise<void> {
    return new Promise((resolve, reject) => {
      // Si ya está cargado, resolver inmediatamente
      if (typeof Stripe !== 'undefined') {
        resolve();
        return;
      }

      // Verificar si ya existe el script
      const existingScript = document.querySelector('script[src="https://js.stripe.com/v3/"]');
      
      if (!existingScript) {
        // Crear y cargar el script dinámicamente
        const script = document.createElement('script');
        script.src = 'https://js.stripe.com/v3/';
        script.async = true;
        
        script.onload = () => {
          this.checkStripeAvailable(resolve, reject);
        };
        
        script.onerror = () => {
          console.error('Error al cargar el script de Stripe.js');
          reject(new Error('No se pudo cargar Stripe.js. Verifique su conexión a internet.'));
        };
        
        document.head.appendChild(script);
      } else {
        this.checkStripeAvailable(resolve, reject);
      }
    });
  }

  private checkStripeAvailable(resolve: () => void, reject: (error: Error) => void) {
    let attempts = 0;
    const maxAttempts = 20; // 10 segundos máximo
    
    const checkStripe = () => {
      attempts++;
      
      if (typeof Stripe !== 'undefined') {
        resolve();
      } else if (attempts >= maxAttempts) {
        console.error('Timeout esperando Stripe.js');
        reject(new Error('Stripe.js no se pudo cargar después de varios intentos. Verifique su conexión a internet.'));
      } else {
        setTimeout(checkStripe, 500);
      }
    };
    
    checkStripe();
  }

  showSnackBar(message: string, panelClass: string) {
    this._snackBar.open(message, 'Cerrar', {
      duration: 5000,
      horizontalPosition: 'center',
      verticalPosition: 'bottom',
      panelClass: [panelClass]
    });
  }

  onBackClick() {
    // Confirmar si el usuario quiere cancelar el pago
    const confirmCancel = confirm('¿Está seguro que desea cancelar el proceso de pago?');
    if (confirmCancel) {
      // Limpiar click_id cuando se cancela el pago
      this.clickTrackingService.clearClickId();
      console.log('🛡️ Click ID limpiado al cancelar el pago');
      this.router.navigate(['/paywall']);
    }
  }

  onClose() {
    // Limpiar datos y navegar a inicio
    const confirmClose = confirm('¿Está seguro que desea salir? Se perderá el progreso del pago.');
    if (confirmClose) {
      localStorage.removeItem('stripeCheckoutData');
      // Limpiar click_id cuando se abandona completamente el flujo
      this.clickTrackingService.clearClickId();
      console.log('🛡️ Click ID limpiado al abandonar el flujo');
      this.router.navigate(['/home']);
    }
  }

  onTermsClick() {
    this.modalService.openTermsAndConditions({
      panelClass: 'custom-bottom-sheet'
    });
  }
}
