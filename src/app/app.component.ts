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
      isAndroidDevice: () => boolean;
      createButton?: () => void;
      forceCheck: () => {
        isMobile: boolean;
        isInstalled: boolean;
        promptExists: boolean;
        elementsExist: boolean;
        isAndroid?: boolean;
        isChrome?: boolean;
      };
      getStatus: () => {
        promptAvailable: boolean;
        promptShown: boolean;
        isMobile: boolean;
        isInstalled: boolean;
        installable: boolean;
        isAndroid?: boolean;
        isChrome?: boolean;
      };
      debug?: {
        setDebug: (value: boolean) => void;
        promptData: () => any;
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
  private modalTimerSet = false; // Flag para controlar que el timer se configure solo una vez
  private modalShownThisSession = false; // Flag para controlar que el modal se muestre solo una vez por sesión
  private timerPending = true; // Flag para bloquear cualquier intento de mostrar el modal antes del timer
  private isDesktop = false; // Flag para identificar si es un dispositivo desktop
  
  constructor(
    private matIconRegistry: MatIconRegistry,
    private sanitizer: DomSanitizer,
    private router: Router,
    private zone: NgZone,
    public pwaService: PwaService,
    private platform: Platform
  ) {
    // Registrar todos los íconos SVG
    this.registerIcons();
    
    // Configurar el servicio de Auth
    const role = localStorage.getItem('role');
    if(!role){
      localStorage.setItem('role', 'guest');
    }
    
    // Detectar si es un dispositivo desktop
    this.isDesktop = this.detectDesktop();
    
    // Crear utilidades de depuración
    this.setupDebugTools();
  }
  
  // Método para detectar si el dispositivo es desktop
  private detectDesktop(): boolean {
    // Consideramos desktop si no es móvil (no es Android ni iOS) y el ancho es mayor a 768px
    const isMobile = this.platform.ANDROID || this.platform.IOS;
    const isLargeScreen = window.innerWidth > 768;
    return !isMobile && isLargeScreen;
  }
  
  ngOnInit() {
    // Limpiar cualquier registro de rechazo anterior
    localStorage.removeItem('pwa-prompt-dismissed');
    
    // Suscribirse al observable del servicio PWA para saber cuándo mostrar el botón de instalación
    this.subscriptions.push(
      this.pwaService.showInstallPrompt$.subscribe(show => {
        this.zone.run(() => {
          // Solo mostrar si no se ha mostrado en esta sesión Y el timer de 35 segundos ya ha pasado Y no es desktop
          if (show && !this.modalShownThisSession && !this.timerPending && !this.isDesktop) {
            this.showInstallButton = show;
            this.modalShownThisSession = true; // Marcar como mostrado en esta sesión
            console.log('[PWA] Estado del botón de instalación actualizado:', show);
          } else {
            console.log('[PWA] Ignorando solicitud de mostrar botón - Timer pendiente, ya mostrado o es desktop');
          }
        });
      })
    );
    
    // Verificar periódicamente el estado (pero no para mostrar el botón)
    this.startPeriodicCheck();
    
    // Detectar tamaño de pantalla para responsive design
    this.width = window.innerWidth;
    window.addEventListener('resize', () => {
      this.width = window.innerWidth;
    });
    
    // Realizar la consulta de try-and-buy al iniciar la aplicación
    this.loadTryAndBuyConfig();
    
    // Escuchar cada vez que se navega a una nueva ruta
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        // Hacer la consulta cada vez que se navegue
        this.loadTryAndBuyConfig();
      });
    
    // Evento para el prompt de instalación disponible
    window.addEventListener('pwa-prompt-available', () => {
      console.log('[PWA] Evento pwa-prompt-available recibido');
      // Solo mostrar si está dentro del tiempo de espera de 35 segundos
      // y no se ha mostrado en esta sesión Y el timer ya ha pasado Y no es desktop
      if (!this.modalShownThisSession && this.modalTimerSet && !this.timerPending && !this.isDesktop) {
        this.zone.run(() => {
          this.showInstallButton = true;
          this.modalShownThisSession = true; // Marcar como mostrado
        });
      } else {
        console.log('[PWA] Ignorando evento pwa-prompt-available - Timer pendiente, ya mostrado o es desktop');
      }
    });
    
    // Nuevo evento específico para dispositivos Android
    window.addEventListener('pwa-android-force-button', () => {
      console.log('[PWA] Evento específico de Android recibido');
      // Solo mostrar si está dentro del tiempo de espera de 35 segundos
      // y no se ha mostrado en esta sesión Y el timer ya ha pasado Y no es desktop
      if (!this.modalShownThisSession && this.modalTimerSet && !this.timerPending && !this.isDesktop) {
        this.zone.run(() => {
          if (this.pwaService.isAndroid && !this.pwaService.standaloneMode) {
            this.showInstallButton = true;
            this.modalShownThisSession = true; // Marcar como mostrado
            console.log('[PWA] Botón de instalación forzado para Android');
          }
        });
      } else {
        console.log('[PWA] Ignorando evento pwa-android-force-button - Timer pendiente, ya mostrado o es desktop');
      }
    });
    
    // Escuchar cuando la app ha sido instalada
    window.addEventListener('pwa-installed-success', () => {
      console.log('[PWA] Evento pwa-installed-success recibido');
      this.zone.run(() => {
        this.showInstallButton = false;
        // Guardar en localStorage que se instaló la app
        localStorage.setItem('pwa-installed', 'true');
      });
    });
    
    // Escuchar cuando el usuario completa el proceso de instalación manual
    window.addEventListener('pwa-manual-install-completed', () => {
      console.log('[PWA] Usuario ha completado el proceso de instalación manual');
      this.zone.run(() => {
        this.showInstallButton = false;
        // Guardar en localStorage que se instaló la app
        localStorage.setItem('pwa-installed', 'true');
      });
    });
  }
  
  ngAfterViewInit() {
    this.registerServiceWorker();
    
    // Forzar ocultar modal al inicio para evitar flashes
    this.showInstallButton = false;
    
    // Verificar si ya está instalada o en modo standalone o es desktop
    if (this.pwaService.standaloneMode || localStorage.getItem('pwa-installed') === 'true' || this.isDesktop) {
      console.log('[PWA] App ya instalada, en modo standalone o es un dispositivo desktop, no se mostrará el prompt');
      this.showInstallButton = false;
      return;
    }
    
    // Eliminamos la verificación de lastDismissed para permitir que aparezca en cada recarga
    // siempre que no esté instalada
    
    // Retraso de 35 segundos antes de verificar el estado del instalador
    // Solo configuramos el timer una vez
    if (!this.modalTimerSet) {
      console.log('[PWA] Configurando timer de 35 segundos para mostrar prompt');
      this.modalTimerSet = true;
      this.timerPending = true; // Bloquear cualquier intento de mostrar el modal antes del timer
      
      setTimeout(() => {
        // Desbloquear después de los 35 segundos
        this.timerPending = false; 
        console.log('[PWA] Timer de 35 segundos completado, permitiendo mostrar prompt');
        
        // Verificar de nuevo si no se ha mostrado y no está instalada y no es desktop
        if (!this.modalShownThisSession && 
            !this.pwaService.standaloneMode && 
            localStorage.getItem('pwa-installed') !== 'true' &&
            !this.isDesktop) {
          console.log('[PWA] Verificando instalador');
          this.forceCheckPwaInstaller();
        }
      }, 35000); // 35 segundos de retraso
    }
    
    // Eliminar listeners duplicados que estaban en ngAfterViewInit
  }
  
  ngOnDestroy() {
    // Limpiar todas las suscripciones
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }
  
  // Verificación periódica para depuración
  private startPeriodicCheck() {
    // Esta verificación periódica SOLO se usa para ocultar el botón si ya está instalada
    // NUNCA para mostrar el botón
    const subscription = interval(10000).subscribe(() => {
      // Verificar solo si necesitamos ocultar el botón
      if (this.showInstallButton) {
        // Si la app está instalada o es un dispositivo desktop, ocultar el botón
        if (this.pwaService.standaloneMode || localStorage.getItem('pwa-installed') === 'true' || this.isDesktop) {
          console.log('[PWA] App instalada o dispositivo desktop detectado en verificación periódica, ocultando botón');
          this.zone.run(() => {
            this.showInstallButton = false;
          });
        }
      }
      
      // Verificación adicional: si el modal está visible pero no debería estarlo aún
      if (this.showInstallButton && this.timerPending) {
        console.log('[PWA] Modal visible antes de tiempo, ocultando hasta que el timer termine');
        this.zone.run(() => {
          this.showInstallButton = false;
        });
      }
    });
    
    // Agregar a las suscripciones para limpiarlas en ngOnDestroy
    this.subscriptions.push(subscription);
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
          isDesktop: this.isDesktop,
          isStandalone: this.pwaService.standaloneMode,
          timerPending: this.timerPending,
          modalShownThisSession: this.modalShownThisSession
        };
        console.log('[PWA] Estado actual:', status);
        return status;
      },
      forceShow: () => {
        // Solo permitir forzar la visualización si el timer ya pasó y no es desktop
        if (this.timerPending) {
          console.log('[PWA] No se puede forzar la visualización hasta que termine el timer de 35 segundos');
          return;
        }
        
        if (this.isDesktop) {
          console.log('[PWA] No se puede forzar la visualización en dispositivos desktop');
          return;
        }
        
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
    console.log('[PWA] Iniciando instalación nativa de la PWA');
    
    // No permitir la instalación en dispositivos desktop
    if (this.isDesktop) {
      console.log('[PWA] Instalación no disponible en dispositivos desktop');
      this.hideInstallButton();
      return;
    }
    
    // Para iOS simplemente mostramos instrucciones (el botón ya está en el HTML)
    if (this.pwaService.isIos) {
      console.log('[PWA] Dispositivo iOS detectado, mostrando instrucciones específicas');
      // No hacemos nada especial aquí, ya que el diseño específico para iOS
      // se muestra directamente en el HTML
      return;
    }
    
    // Verificar si hay deferredPrompt disponible directamente
    if (window.deferredPrompt) {
      try {
        console.log('[PWA] Usando prompt nativo directamente');
        window.deferredPrompt.prompt();
        
        window.deferredPrompt.userChoice.then((choiceResult: any) => {
          if (choiceResult.outcome === 'accepted') {
            console.log('[PWA] Usuario aceptó la instalación');
            this.showInstallButton = false;
            // Guardar en localStorage que el usuario instaló la app
            localStorage.setItem('pwa-installed', 'true');
            
            // Disparar evento para que otros componentes sepan que se instaló
            window.dispatchEvent(new CustomEvent('pwa-installed-success'));
          } else {
            console.log('[PWA] Usuario rechazó la instalación');
            // No guardar nada en localStorage para permitir que vuelva a aparecer
          }
          window.deferredPrompt = null;
        }).catch((error: any) => {
          console.error('[PWA] Error en userChoice:', error);
        });
        return;
      } catch(error) {
        console.error('[PWA] Error al mostrar prompt nativo directo:', error);
      }
    }
    
    // Alternativa: usar el instalador nativo
    if (window.pwaInstaller && typeof window.pwaInstaller.showPrompt === 'function') {
      console.log('[PWA] Usando instalador nativo');
      try {
        window.pwaInstaller.showPrompt();
        // El evento pwa-installed-success debería ser disparado por el instalador
        // cuando se complete la instalación, pero por si acaso, marcamos como instalado
        localStorage.setItem('pwa-installed', 'true');
      } catch (error) {
        console.log('[PWA] No se pudo mostrar el prompt nativo:', error);
      }
      return;
    }
    
    // Especial para Android: mostrar instrucciones de instalación manual
    if (this.pwaService.isAndroid) {
      console.log('[PWA] En Android: mostrando instrucciones específicas');
      // No marcamos automáticamente como instalado, ya que depende de que el usuario
      // siga las instrucciones y complete el proceso
      // El evento pwa-manual-install-completed debe ser disparado cuando el usuario 
      // indique que completó la instalación manual
      return;
    }
    
    console.log('[PWA] No hay prompt nativo disponible');
  }
  
  // Nuevo método para ocultar el botón/diálogo de instalación
  hideInstallButton() {
    console.log('[PWA] Usuario cerró el diálogo de instalación');
    this.zone.run(() => {
      this.showInstallButton = false;
      // Ya no guardamos nada en localStorage cuando el usuario cancela
      // para que vuelva a aparecer al recargar
      
      // Simplemente ocultamos el modal para la sesión actual
      this.modalShownThisSession = true;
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
    const checkTry = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/CheckTry.svg');
    const cancelOutline = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/cancel-outline.svg');
    const checkWhite = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/check-circled-outline-white.svg');
    const arrowBack = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/arrow-back.svg');
    
    this.matIconRegistry.addSvgIcon('my-cancelOriginal', safeIconUrl);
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
    this.width = window.screen.width;

    const role = localStorage.getItem('role');
    if(!role){
      localStorage.setItem('role', 'guest');
    }
    document.addEventListener('contextmenu', event => event.preventDefault());

    this.servicioAuth.getTryandBuy().subscribe((response:any)=>{

    })

    this.matIconRegistry.addSvgIcon('my-cancelBaja', cancelBaja);
    this.matIconRegistry.addSvgIcon('my-check-try', checkTry);
    this.matIconRegistry.addSvgIcon('my-cancelOutline', cancelOutline);
    this.matIconRegistry.addSvgIcon('my-check-white', checkWhite);
    this.matIconRegistry.addSvgIcon('my-arrowBack', arrowBack);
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
  
  // Forzar la verificación del instalador PWA
  private forceCheckPwaInstaller() {
    console.log('[PWA] Verificando estado del instalador manualmente');
    
    // Verificar si el timer está pendiente aún
    if (this.timerPending) {
      console.log('[PWA] El timer de 35 segundos aún no ha terminado, no mostrar prompt');
      return;
    }
    
    // Verificar si ya está instalada o en modo standalone o es desktop
    if (this.pwaService.standaloneMode || localStorage.getItem('pwa-installed') === 'true' || this.isDesktop) {
      console.log('[PWA] App ya instalada, marcada como instalada o es un dispositivo desktop, no se mostrará el prompt');
      this.showInstallButton = false;
      return;
    }
    
    // Verificar si ya se mostró en esta sesión
    if (this.modalShownThisSession) {
      console.log('[PWA] Ya se mostró el modal en esta sesión, no mostrar de nuevo');
      return;
    }
    
    // Caso especial para iOS: siempre mostrar el prompt de iOS
    if (this.pwaService.isIos && !this.pwaService.standaloneMode) {
      console.log('[PWA] Dispositivo iOS detectado, mostrando prompt específico para iOS');
      this.zone.run(() => {
        this.showInstallButton = true;
        this.modalShownThisSession = true; // Marcar como mostrado
      });
      return;
    }
    
    // Comprobar si hay un prompt disponible en window
    if (window.deferredPrompt) {
      console.log('[PWA] Se encontró un prompt guardado en window');
      this.zone.run(() => {
        this.showInstallButton = true;
        this.modalShownThisSession = true; // Marcar como mostrado
      });
      return;
    }
    
    // Comprobar si el instalador nativo está disponible
    if (window.pwaInstaller) {
      console.log('[PWA] Instalador nativo detectado');
      try {
        // Forzar verificación completa
        const status = window.pwaInstaller.forceCheck();
        console.log('[PWA] Estado del instalador nativo:', status);
        
        // Si hay un prompt disponible y no es desktop, mostrar el botón
        if (status.promptExists && !this.isDesktop) {
          console.log('[PWA] Hay un prompt disponible, mostrando botón');
          this.zone.run(() => {
            this.showInstallButton = true;
            this.modalShownThisSession = true; // Marcar como mostrado
          });
        } else if ((status as any).isAndroid && !status.isInstalled && !this.isDesktop) {
          console.log('[PWA] Dispositivo Android sin PWA instalada, mostrar botón de todas formas');
          // En Android siempre mostramos el botón si la app no está instalada
          this.zone.run(() => {
            this.showInstallButton = true;
            this.modalShownThisSession = true; // Marcar como mostrado
          });
          
          // Disparar evento de disponibilidad de prompt para asegurar la visualización
          window.dispatchEvent(new CustomEvent('pwa-prompt-available'));
        } else {
          console.log('[PWA] No se cumplen condiciones para mostrar botón de instalación');
        }
      } catch (error) {
        console.error('[PWA] Error al verificar el instalador nativo:', error);
      }
    } else {
      console.log('[PWA] Instalador nativo no disponible');
      
      // Caso especial para dispositivos Android: mostrar el botón de todas formas
      if (this.pwaService.isAndroid && !this.pwaService.standaloneMode && !this.isDesktop) {
        console.log('[PWA] Dispositivo Android detectado, mostrando botón aunque no haya instalador');
        this.zone.run(() => {
          this.showInstallButton = true;
          this.modalShownThisSession = true; // Marcar como mostrado
        });
      }
    }
  }
  
  // Método para cargar la configuración del try-and-buy
  private loadTryAndBuyConfig() {
    if (this.isLoading) return; // Evitar múltiples llamadas simultáneas
    
    this.isLoading = true;
    this.servicioAuth.getTryandBuy().subscribe({
      next: (response) => {
        // Si el try-and-buy está inactivo, eliminamos la entrada del localStorage
        // en lugar de almacenar un valor falso
        const jsonResponse = JSON.parse(JSON.stringify(response));
        if (jsonResponse.active) {
          localStorage.setItem('tryandbuy', 'true');
        } else {
          localStorage.removeItem('tryandbuy');
        }
        this.tryAndBuySubject.next(response); // Actualiza el BehaviorSubject
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error en try-and-buy:', err);
        this.isLoading = false;
      },
    });
  }
}
