import { Component, CUSTOM_ELEMENTS_SCHEMA, inject, NgZone } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { MatIconRegistry } from "@angular/material/icon";
import { DomSanitizer } from '@angular/platform-browser';
import { UserServiceService } from '@shared/services/userService.service';
import { environment } from '../environments/environment';
import { BehaviorSubject, filter, interval } from 'rxjs';
import { CommonModule } from '@angular/common';

// Definiendo el tipo para la ventana con las propiedades PWA
declare global {
  interface Window {
    deferredPrompt: any;
  }
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  schemas:[CUSTOM_ELEMENTS_SCHEMA]
})
export class AppComponent {
  title = 'soyZen';
  private tryAndBuySubject = new BehaviorSubject<any>(null); // Guarda la respuesta
  public tryAndBuy$ = this.tryAndBuySubject.asObservable();  // Observable al que se pueden suscribir
  private isLoading = false;
  public servicioAuth = inject(UserServiceService);
  
  // Variables para el manejo de la instalación de PWA
  deferredPrompt: any;
  showInstallButton = false;
  
  constructor(
    private matIconRegistry: MatIconRegistry,
    private sanitizer: DomSanitizer,
    private router: Router,
    private zone: NgZone
  ) {
    // Registrar todos los íconos SVG
    this.registerIcons();
    
    // Configurar el servicio de Auth
    const role = localStorage.getItem('role');
    if(!role){
      localStorage.setItem('role', 'guest');
    }
    
    // Iniciar la captura del evento de instalación de PWA
    this.setupPwaInstall();
    
    // Crear utilidades de depuración
    this.setupDebugTools();
    
    // Verificar periódicamente el estado
    this.startPeriodicCheck();
  }
  
  // Configuración de la instalación PWA
  private setupPwaInstall() {
    console.log('[PWA] Configurando captura de eventos de instalación PWA');
    
    // Capturar el evento de instalación de PWA directamente
    window.addEventListener('beforeinstallprompt', (event: any) => {
      console.log('[PWA] Evento beforeinstallprompt capturado directamente en componente', event);
      
      // Prevenir que Chrome muestre su propio prompt
      event.preventDefault();
      
      // Guardar el evento para usarlo después
      this.deferredPrompt = event;
      window.deferredPrompt = event; // Guardamos también en window para acceso global
      
      // Asegurarse de que la UI se actualice dentro de la zona de Angular
      this.zone.run(() => {
        this.showInstallButton = true;
        console.log('[PWA] Botón de instalación activado');
      });
    });
    
    // También escuchar el evento personalizado que se dispara desde index.html
    window.addEventListener('pwa-can-install', ((e: Event) => {
      const customEvent = e as CustomEvent;
      console.log('[PWA] Evento pwa-can-install recibido desde index.html', customEvent.detail);
      
      // Guardar el prompt si no lo tenemos ya
      if (!this.deferredPrompt) {
        this.deferredPrompt = customEvent.detail;
      }
      
      // Actualizar UI
      this.zone.run(() => {
        this.showInstallButton = true;
        console.log('[PWA] Botón de instalación activado por evento personalizado');
      });
    }) as EventListener);
    
    // Comprobar si la app ya está instalada
    window.addEventListener('appinstalled', () => {
      console.log('[PWA] Aplicación instalada correctamente');
      // Ocultar el botón y limpiar el prompt
      this.zone.run(() => {
        this.showInstallButton = false;
        this.deferredPrompt = null;
        window.deferredPrompt = null;
      });
    });
  }
  
  // Crea herramientas de depuración en la consola
  private setupDebugTools() {
    // Exponer funciones para depuración desde la consola
    (window as any).pwaDebug = {
      checkStatus: () => {
        const status = {
          promptDisponible: !!this.deferredPrompt || !!window.deferredPrompt,
          botonVisible: this.showInstallButton,
          detallesPrompt: this.deferredPrompt
        };
        console.log('[PWA] Estado actual:', status);
        return status;
      },
      forceShow: () => {
        this.zone.run(() => {
          this.showInstallButton = true;
          console.log('[PWA] Forzando mostrar botón de instalación');
        });
      },
      installManually: () => {
        this.installPwa();
      }
    };
    
    console.log('[PWA] Herramientas de depuración configuradas. Usa window.pwaDebug en la consola');
  }
  
  // Verificación periódica para depuración
  private startPeriodicCheck() {
    // Verificar cada 10 segundos si tenemos el prompt disponible
    interval(10000).subscribe(() => {
      const componenteEncontrado = !!document.querySelector('.pwa-install-container');
      const dialogoEncontrado = !!this.deferredPrompt || !!window.deferredPrompt;
      const dialogoVisible = this.showInstallButton;
      
      console.log('[PWA] Verificación periódica:', {
        componenteEncontrado,
        dialogoEncontrado,
        dialogoVisible
      });
      
      // Si tenemos el prompt pero no estamos mostrando el botón, mostrarlo
      if (dialogoEncontrado && !dialogoVisible) {
        this.zone.run(() => {
          this.showInstallButton = true;
          console.log('[PWA] Corrigiendo estado del botón a visible');
        });
      }
    });
  }
  
  // Método para instalar la PWA directamente con el prompt nativo
  installPwa() {
    // Intentar usar el prompt guardado en la clase o en window
    const prompt = this.deferredPrompt || window.deferredPrompt;
    
    if (!prompt) {
      console.log('[PWA] No hay prompt disponible para instalar');
      // Mostrar mensaje al usuario
      alert('No se puede instalar la aplicación en este momento. Por favor, intenta más tarde o usa la opción "Instalar" del navegador.');
      return;
    }
    
    console.log('[PWA] Mostrando prompt nativo', prompt);
    
    // Mostrar el prompt nativo
    try {
      prompt.prompt();
      
      // Esperar la respuesta del usuario
      prompt.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
          console.log('[PWA] Usuario aceptó la instalación');
        } else {
          console.log('[PWA] Usuario rechazó la instalación');
        }
        
        // Limpiar el prompt - solo se puede usar una vez
        this.deferredPrompt = null;
        window.deferredPrompt = null;
        
        // Actualizar la UI
        this.zone.run(() => {
          this.showInstallButton = false;
        });
      });
    } catch (error) {
      console.error('[PWA] Error al mostrar el prompt:', error);
      alert('Hubo un error al instalar la aplicación. Por favor, intenta usando la opción del navegador.');
    }
  }
  
  private registerIcons() {
    const safeIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/cancel.svg');
    const lockIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/lock.svg');
    const facebookIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/facebook_white.svg');
    const instagramIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/instagram_white.svg');
    const tiktokIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/tiktok_white.svg');
    const smileVideoIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/smile_video.svg');
    const switchVideoIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/switch_video.svg');
    const bellNotification = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/bell_notification.svg');
    const bellEmpty = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/bell_empty.svg');
    const settings = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/settings.svg');
    const email = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/mail.svg');
    const eye = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/eye-empty.svg');
    const eyeoff = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/eye-off.svg');
    const user = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/user.svg');
    const smartphone = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/smartphone-device.svg');
    const checkCircle = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/check-circled-outline.svg');
    const cancelCircle = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/cancel-circle.svg');
    const deleteCircle = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/delete-circled-outline.svg');
    const shareAndroid = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/share-android.svg');
    const expand = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/expand.svg');
    const cancel = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/cancel.svg');
    const cancelClose = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/cancelClose.svg');
    const link = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/link.svg');
    const cancelClosito = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/cancelClosito.svg');
    const icoLinkWhite = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/icoLinkWhite.svg');
    const shareAndroidBlack = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/share-androidBlack.svg');
    const cancelBaja = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/cancelBaja.svg');
    this.matIconRegistry.addSvgIcon('my-cancel', safeIconUrl);
    this.matIconRegistry.addSvgIcon('my-lock', lockIconUrl);
    this.matIconRegistry.addSvgIcon('my-facebook-white', facebookIconUrl);
    this.matIconRegistry.addSvgIcon('my-instagram-white', instagramIconUrl);
    this.matIconRegistry.addSvgIcon('my-tiktok-white', tiktokIconUrl);
    this.matIconRegistry.addSvgIcon('my-smile-video', smileVideoIconUrl);
    this.matIconRegistry.addSvgIcon('my-switch-video', switchVideoIconUrl);
    this.matIconRegistry.addSvgIcon('my-bell-notification', bellNotification);
    this.matIconRegistry.addSvgIcon('my-bell-empty', bellEmpty);
    this.matIconRegistry.addSvgIcon('my-settings', settings);
    this.matIconRegistry.addSvgIcon('my-email', email);
    this.matIconRegistry.addSvgIcon('my-eye', eye);
    this.matIconRegistry.addSvgIcon('my-eyeoff', eyeoff);
    this.matIconRegistry.addSvgIcon('my-user', user); 
    this.matIconRegistry.addSvgIcon('my-smartphone', smartphone);
    this.matIconRegistry.addSvgIcon('my-check-circle', checkCircle);
    this.matIconRegistry.addSvgIcon('my-cancel-circle', cancelCircle);
    this.matIconRegistry.addSvgIcon('my-delete-circle', deleteCircle);
    this.matIconRegistry.addSvgIcon('my-share-android', shareAndroid);
    this.matIconRegistry.addSvgIcon('my-expand', expand);
    this.matIconRegistry.addSvgIcon('my-cancel2', cancel);
    this.matIconRegistry.addSvgIcon('my-cancelClose', cancelClose);
    this.matIconRegistry.addSvgIcon('my-link', link);
    this.matIconRegistry.addSvgIcon('my-cancelClosito', cancelClosito);
    this.matIconRegistry.addSvgIcon('my-icoLinkWhite', icoLinkWhite);
    this.matIconRegistry.addSvgIcon('my-share-androidBlack', shareAndroidBlack);
    this.matIconRegistry.addSvgIcon('my-cancelBaja', cancelBaja);
    this.width = window.screen.width;
  }

  onChanges(){

  }
  
  ngOnInit() {
    // Escuchar cada vez que se navega a una nueva ruta
   this.router.events
    .pipe(filter(event => event instanceof NavigationEnd))
    .subscribe(() => {
      // Hacer la consulta cada vez que se navegue
      this.servicioAuth.getTryandBuy().subscribe({
        next: (response) => {
          localStorage.setItem('tryandbuy', JSON.parse(JSON.stringify(response)).active);
          this.tryAndBuySubject.next(response); // Actualiza el BehaviorSubject
        },
        error: (err) => console.error('Error en try-and-buy:', err),
      });
    });
  }

  ngAfterViewInit(){
    this.registerServiceWorker();
    
    // Verificar si tenemos un prompt guardado en la ventana
    setTimeout(() => {
      if (window.deferredPrompt && !this.showInstallButton) {
        console.log('[PWA] Se encontró un prompt guardado en window');
        this.deferredPrompt = window.deferredPrompt;
        this.zone.run(() => {
          this.showInstallButton = true;
        });
      }
    }, 3000);
  }

  registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/clevertap_sw.js')
          .then(registration => {
            console.log('Service Worker registration successful with scope: ', registration.scope);
          })
          .catch(err => {
            console.log('Service Worker registration failed: ', err);
          });
      });
    }
  }

  requestNotificationPermission() {
    if ('Notification' in window) {
      Notification.requestPermission().then(permission => {
        if (permission !== 'granted') {
          this.showNotificationPrompt();
        }
      });
    }
  }

  showNotificationPrompt() {
    const result = confirm(
      "Would you like to receive notifications?\n\n" +
      "We promise not to spam you.\n\n" +
      "Click OK to enable, Cancel to decline."
    );

    if (result) {
      console.log('User accepted notifications');
    } else {
      console.log('User rejected notifications');
    }
  }
  public width:number = 0;
}
