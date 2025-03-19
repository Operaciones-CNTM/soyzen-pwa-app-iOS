import { Component, CUSTOM_ELEMENTS_SCHEMA, inject, NgZone, OnInit, OnDestroy, AfterViewInit } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { MatIconRegistry } from "@angular/material/icon";
import { DomSanitizer } from '@angular/platform-browser';
import { UserServiceService } from '@shared/services/userService.service';
import { environment } from '../environments/environment';
import { BehaviorSubject, filter, interval, Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { PwaService } from '@shared/services/pwa.service';
import { Platform } from '@angular/cdk/platform';

// Definiendo el tipo para la ventana con las propiedades PWA
declare global {
  interface Window {
    deferredPrompt: any;
    pwaInstaller?: {
      showPrompt: () => void;
      isAvailable: () => boolean;
      isMobile: () => boolean;
      isInstalled: () => boolean;
      getStatus: () => {
        promptAvailable: boolean;
        isMobile: boolean;
        isInstalled: boolean;
      };
    };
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
export class AppComponent implements OnInit, OnDestroy, AfterViewInit {
  title = 'soyZen';
  private tryAndBuySubject = new BehaviorSubject<any>(null); // Guarda la respuesta
  public tryAndBuy$ = this.tryAndBuySubject.asObservable();  // Observable al que se pueden suscribir
  private isLoading = false;
  public servicioAuth = inject(UserServiceService);
  public width: number = 0;
  
  // Variables para el manejo de la instalación de PWA
  showInstallButton = false;
  private subscriptions: Subscription[] = [];
  
  constructor(
    private matIconRegistry: MatIconRegistry,
    private sanitizer: DomSanitizer,
    private router: Router,
    private zone: NgZone,
    private pwaService: PwaService,
    private platform: Platform
  ) {
    // Registrar todos los íconos SVG
    this.registerIcons();
    
    // Configurar el servicio de Auth
    const role = localStorage.getItem('role');
    if(!role){
      localStorage.setItem('role', 'guest');
    }
    
    // Crear utilidades de depuración
    this.setupDebugTools();
  }
  
  ngOnInit() {
    // Suscribirse al observable del servicio PWA para saber cuándo mostrar el botón de instalación
    this.subscriptions.push(
      this.pwaService.showInstallPrompt$.subscribe(show => {
        this.zone.run(() => {
          this.showInstallButton = show;
          console.log('[PWA] Estado del botón de instalación actualizado:', show);
        });
      })
    );
    
    // Verificar periódicamente el estado
    this.startPeriodicCheck();
    
    // Detectar tamaño de pantalla para responsive design
    this.width = window.innerWidth;
    window.addEventListener('resize', () => {
      this.width = window.innerWidth;
    });
    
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
  
  ngAfterViewInit() {
    this.registerServiceWorker();
    
    // Verificar si tenemos un prompt guardado en la ventana
    setTimeout(() => {
      if (window.deferredPrompt && !this.showInstallButton) {
        console.log('[PWA] Se encontró un prompt guardado en window');
        this.showInstallButton = true;
      }
      
      // Verificar si tenemos el instalador nativo disponible
      if (window.pwaInstaller) {
        console.log('[PWA] Instalador nativo detectado');
        const status = window.pwaInstaller.getStatus();
        console.log('[PWA] Estado del instalador nativo:', status);
      }
    }, 3000);
  }
  
  ngOnDestroy() {
    // Limpiar todas las suscripciones
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }
  
  // Verificación periódica para depuración
  private startPeriodicCheck() {
    // Verificar cada 10 segundos si tenemos el prompt disponible
    interval(10000).subscribe(() => {
      const componenteEncontrado = !!document.querySelector('.pwa-install-container');
      const promptAvailable = this.pwaService.canPromptForInstallation();
      const dialogoVisible = this.showInstallButton;
      
      console.log('[PWA] Verificación periódica:', {
        componenteEncontrado,
        promptAvailable,
        dialogoVisible
      });
    });
  }
  
  // Crea herramientas de depuración en la consola
  private setupDebugTools() {
    // Exponer funciones para depuración desde la consola
    (window as any).pwaDebug = {
      ...(window as any).pwaDebug,
      checkStatus: () => {
        const status = {
          promptDisponible: !!(window as any).deferredPrompt,
          botonVisible: this.showInstallButton,
          isIos: this.pwaService.isIos,
          isAndroid: this.pwaService.isAndroid,
          isStandalone: this.pwaService.standaloneMode
        };
        console.log('[PWA] Estado actual:', status);
        return status;
      },
      forceShow: () => {
        this.zone.run(() => {
          this.pwaService.showInstallPrompt();
          console.log('[PWA] Forzando mostrar diálogo de instalación');
        });
      },
      installManually: () => {
        this.installPwa();
      }
    };
    
    console.log('[PWA] Herramientas de depuración configuradas. Usa window.pwaDebug en la consola');
  }
  
  // Método para instalar la PWA 
  installPwa() {
    console.log('[PWA] Iniciando instalación via AppComponent');
    
    // Verificar si el instalador nativo está disponible
    if (window.pwaInstaller && window.pwaInstaller.isAvailable()) {
      console.log('[PWA] Usando instalador nativo');
      window.pwaInstaller.showPrompt();
      return;
    }
    
    // Si no está disponible el instalador nativo, usar el método del servicio
    this.pwaService.installPwa()
      .then(installed => {
        console.log('[PWA] Instalación completada:', installed);
        if (installed) {
          this.showInstallButton = false;
        }
      })
      .catch(error => {
        console.error('[PWA] Error durante la instalación:', error);
      });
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
    this.matIconRegistry.addSvgIcon('my-cancel', cancel);
    this.matIconRegistry.addSvgIcon('my-cancelClose', cancelClose);
    this.matIconRegistry.addSvgIcon('my-link', link);
    this.matIconRegistry.addSvgIcon('my-cancelClosito', cancelClosito);
    this.matIconRegistry.addSvgIcon('my-icoLinkWhite', icoLinkWhite);
    this.matIconRegistry.addSvgIcon('my-share-androidBlack', shareAndroidBlack);
    this.matIconRegistry.addSvgIcon('my-cancelBaja', cancelBaja);
  }
  
  requestNotificationPermission() {
    if ('Notification' in window) {
      Notification.requestPermission().then(permission => {
        console.log('Notification permission:', permission);
      });
    }
  }
  
  showNotificationPrompt() {
    // Esta función se puede llamar desde la UI para pedir permisos
    this.requestNotificationPermission();
  }
}
