import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatBottomSheet, MatBottomSheetModule } from '@angular/material/bottom-sheet';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { PaywallHeaderComponent } from '../paywall/components/paywall-header/paywall-header.component';
import { PaywallFooterComponent } from '../paywall/components/paywall-footer/paywall-footer.component';
import { TerminosCondicionesGlobalComponent } from '../../shared/components/terminos-condiciones-global/terminos-condiciones-global.component';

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
    MatBottomSheetModule,
    PaywallHeaderComponent,
    PaywallFooterComponent,
    TerminosCondicionesGlobalComponent
  ],
  templateUrl: './paywall-pay-stripe.component.html',
  styleUrls: ['./paywall-pay-stripe.component.scss']
})
export class PaywallPayStripeComponent implements OnInit, OnDestroy {
  
  // Clave pública de Stripe - Cambiar por la tuya real
  private readonly STRIPE_PUBLIC_KEY = 'pk_test_HWqz8BZPQLKkhciKQZDfSW7X';
  
  isMobile: boolean = false;
  isLoading: boolean = true;
  checkoutReady: boolean = false;
  errorMessage: string = '';
  
  stripeCheckoutData: StripeCheckoutData | null = null;
  productInfo: any = null;

  // Variables para rastrear instancias de Stripe
  private stripeInstance: any = null;
  private checkoutInstance: any = null;

  constructor(
    private router: Router,
    private _snackBar: MatSnackBar,
    private sanitizer: DomSanitizer,
    private bottomSheet: MatBottomSheet
  ) {}

  ngOnInit() {
    console.log('🎯 PaywallPayStripeComponent - ngOnInit iniciado');
    this.checkScreenSize();
    this.loadStripeCheckoutData();
  }

  ngOnDestroy() {
    console.log('🔥 PaywallPayStripeComponent - ngOnDestroy');
    
    // Destruir instancia de checkout si existe
    if (this.checkoutInstance) {
      console.log('🧹 Destruyendo instancia de checkout...');
      try {
        this.checkoutInstance.destroy();
        console.log('✅ Checkout destruido correctamente');
      } catch (error) {
        console.warn('⚠️ Error al destruir checkout:', error);
      }
      this.checkoutInstance = null;
    }
    
    // Limpiar variables de Stripe
    this.stripeInstance = null;
    
    // Limpiar contenedor DOM si todavía existe
    const checkoutElement = document.getElementById('checkout');
    if (checkoutElement) {
      checkoutElement.innerHTML = '';
      console.log('🧹 Contenedor DOM limpiado en ngOnDestroy');
    }
  }

  checkScreenSize() {
    this.isMobile = window.innerWidth < 768;
    console.log('📱 Screen size check - isMobile:', this.isMobile);
  }

  loadStripeCheckoutData() {
    console.log('💾 Cargando datos de Stripe desde localStorage...');
    const storedData = localStorage.getItem('stripeCheckoutData');
    
    if (!storedData) {
      console.error('❌ No se encontraron datos de Stripe en localStorage');
      this.errorMessage = 'No se encontraron datos de pago. Por favor, intente nuevamente.';
      this.isLoading = false;
      return;
    }

    console.log('✅ Datos encontrados en localStorage:', storedData);

    try {
      this.stripeCheckoutData = JSON.parse(storedData);
      this.productInfo = this.stripeCheckoutData?.product_info;
      
      console.log('📦 Datos de Stripe parseados:', this.stripeCheckoutData);
      console.log('🛍️ Información del producto:', this.productInfo);
      
      // Validaciones adicionales
      this.validateStripeData();
      
      if (this.stripeCheckoutData?.success) {
        console.log('✅ Datos válidos, iniciando checkout...');
        // Pequeño delay para asegurar que el DOM esté listo
        setTimeout(() => this.initializeCheckout(), 100);
      } else {
        console.error('❌ Datos de Stripe inválidos - success: false');
        this.errorMessage = 'Error en los datos de pago. Por favor, intente nuevamente.';
        this.isLoading = false;
      }
    } catch (error) {
      console.error('❌ Error parsing checkout data:', error);
      this.errorMessage = 'Error al procesar los datos de pago.';
      this.isLoading = false;
    }
  }

  private validateStripeData() {
    if (!this.stripeCheckoutData) {
      throw new Error('No hay datos de Stripe');
    }

    console.log('🔍 Validando datos de Stripe...');
    
    // Verificar client_secret
    if (!this.stripeCheckoutData.client_secret) {
      console.error('❌ Falta client_secret');
      throw new Error('Falta client_secret');
    }
    
    // Decodificar el client_secret si viene URL encoded
    const originalClientSecret = this.stripeCheckoutData.client_secret;
    this.stripeCheckoutData.client_secret = this.decodeClientSecret(originalClientSecret);
    
    console.log('🔧 Client secret original:', originalClientSecret);
    console.log('🔧 Client secret decodificado:', this.stripeCheckoutData.client_secret);
    
    if (!this.stripeCheckoutData.client_secret.startsWith('cs_')) {
      console.error('❌ Client secret inválido:', this.stripeCheckoutData.client_secret);
      throw new Error('Client secret con formato inválido');
    }
    
    // Verificar product_info
    if (!this.stripeCheckoutData.product_info) {
      console.warn('⚠️ Falta información del producto');
    }
    
    console.log('✅ Datos de Stripe validados correctamente');
  }

  private decodeClientSecret(clientSecret: string): string {
    try {
      // Decodificar URL encoding
      const decoded = decodeURIComponent(clientSecret);
      console.log('🔓 Client secret decodificado exitosamente');
      return decoded;
    } catch (error) {
      console.warn('⚠️ Error decodificando client secret, usando original:', error);
      return clientSecret;
    }
  }

  // Función async para inicializar Stripe checkout (como en tu HTML funcional)
  async initializeCheckout() {
    const loadingElement = document.getElementById('loading-message');
    const checkoutElement = document.getElementById('checkout');
    const errorContainer = document.getElementById('error-container');
    
    if (!this.stripeCheckoutData?.client_secret) {
      this.errorMessage = 'No se pudo obtener la información de pago.';
      this.isLoading = false;
      return;
    }

    try {
      // Verificar si Stripe está disponible con un mecanismo de retry
      await this.waitForStripe();
      
      // Limpiar instancia anterior si existe
      if (this.checkoutInstance) {
        console.log('🧹 Limpiando instancia anterior de checkout...');
        try {
          this.checkoutInstance.destroy();
        } catch (error) {
          console.warn('⚠️ Error al destruir checkout anterior:', error);
        }
        this.checkoutInstance = null;
      }
      
      // Asegurar que el contenedor esté completamente vacío
      if (checkoutElement) {
        checkoutElement.innerHTML = '';
        console.log('🧹 Contenedor de checkout limpiado');
      }
      
      // Crear nueva instancia de Stripe si no existe o usar la existente
      if (!this.stripeInstance) {
        this.stripeInstance = Stripe(this.STRIPE_PUBLIC_KEY);
        console.log('✨ Nueva instancia de Stripe creada');
      }
      
      // Crear nueva instancia de checkout
      console.log('🚀 Creando nueva instancia de Embedded Checkout...');
      this.checkoutInstance = await this.stripeInstance.initEmbeddedCheckout({
        clientSecret: this.stripeCheckoutData.client_secret
      });
      
      // Ocultar mensaje de carga y mostrar checkout
      this.isLoading = false;
      this.checkoutReady = true;
      
      // Pequeño delay para asegurar que Angular actualice el DOM
      setTimeout(() => {
        const updatedCheckoutElement = document.getElementById('checkout');
        if (updatedCheckoutElement && this.checkoutInstance) {
          // Montar el checkout en el contenedor vacío
          this.checkoutInstance.mount('#checkout');
          console.log('✅ Stripe checkout inicializado correctamente');
        } else {
          console.error('❌ No se encontró el elemento checkout después de la actualización');
          this.errorMessage = 'Error al cargar el contenedor de pago.';
        }
      }, 100);
      
    } catch (error: any) {
      console.error('❌ Error al inicializar Stripe checkout:', error);
      
      // Ocultar mensaje de carga
      this.isLoading = false;
      
      // Mostrar error específico para múltiples instancias
      if (error.message && error.message.includes('multiple Embedded Checkout')) {
        this.errorMessage = 'Error de configuración de pago. Por favor, refresque la página e intente nuevamente.';
        console.log('🔄 Sugiriendo refresh por error de múltiples instancias');
      } else {
        this.errorMessage = error.message || 'Error al cargar el sistema de pagos. Intente refrescar la página.';
      }
    }
  }

  // Función auxiliar para cargar y esperar Stripe.js
  private async waitForStripe(): Promise<void> {
    return new Promise((resolve, reject) => {
      // Si ya está cargado, resolver inmediatamente
      if (typeof Stripe !== 'undefined') {
        console.log('✅ Stripe.js ya estaba cargado');
        resolve();
        return;
      }

      // Verificar si ya existe el script
      const existingScript = document.querySelector('script[src="https://js.stripe.com/v3/"]');
      
      if (!existingScript) {
        console.log('📦 Cargando Stripe.js dinámicamente...');
        // Crear y cargar el script dinámicamente
        const script = document.createElement('script');
        script.src = 'https://js.stripe.com/v3/';
        script.async = true;
        
        script.onload = () => {
          console.log('✅ Script de Stripe.js cargado correctamente');
          this.checkStripeAvailable(resolve, reject);
        };
        
        script.onerror = () => {
          console.error('❌ Error al cargar el script de Stripe.js');
          reject(new Error('No se pudo cargar Stripe.js. Verifique su conexión a internet.'));
        };
        
        document.head.appendChild(script);
      } else {
        console.log('📦 Script de Stripe.js encontrado, esperando que se cargue...');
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
        console.log('✅ Stripe.js cargado exitosamente');
        resolve();
      } else if (attempts >= maxAttempts) {
        console.error('❌ Timeout esperando Stripe.js');
        reject(new Error('Stripe.js no se pudo cargar después de varios intentos. Verifique su conexión a internet.'));
      } else {
        console.log(`⏳ Esperando Stripe.js... intento ${attempts}/${maxAttempts}`);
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
      this.router.navigate(['/paywall']);
    }
  }

  onClose() {
    // Limpiar datos y navegar a inicio
    const confirmClose = confirm('¿Está seguro que desea salir? Se perderá el progreso del pago.');
    if (confirmClose) {
      localStorage.removeItem('stripeCheckoutData');
      this.router.navigate(['/home']);
    }
  }

  onTermsClick() {
    try {
      // Abrir el componente de términos y condiciones como bottom sheet
      const sheetRef = this.bottomSheet.open(TerminosCondicionesGlobalComponent, {
        panelClass: 'custom-bottom-sheet',
        hasBackdrop: true,
        disableClose: false
      });
      
      // Verificar si se abrió correctamente
      if (!sheetRef) {
        console.error('No se pudo abrir el bottom sheet');
      }
    } catch (error) {
      console.error('Error al abrir el bottom sheet:', error);
    }
  }
}
