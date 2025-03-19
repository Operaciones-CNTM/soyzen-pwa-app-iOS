import { Component, ElementRef, HostListener, OnInit, OnDestroy } from '@angular/core';
import { PwaService } from '../../services/pwa.service';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Subscription } from 'rxjs';
import { Platform } from '@angular/cdk/platform';

// Definición de la interfaz para la ventana con funciones PWA
interface WindowWithPWA {
  installPwa?: () => void;
  opera?: any;
  pwaDebug?: any;
  deferredPrompt?: any;
  // Incluimos todas las propiedades de Window
  [key: string]: any;
}

@Component({
  selector: 'app-pwa-install-dialog',
  templateUrl: './pwa-install-dialog.component.html',
  styleUrls: ['./pwa-install-dialog.component.scss'],
  standalone: true,
  imports: [CommonModule, MatIconModule]
})
export class PwaInstallDialogComponent implements OnInit, OnDestroy {
  private readonly DELAY_TIME = 500; // Reducido a 500ms para una respuesta más rápida
  public showDialog: boolean = false; // Variable para controlar la visibilidad del diálogo
  public isAndroid: boolean = false;
  public isIOS: boolean = false;
  public isMobile: boolean = false;
  public promptAvailable: boolean = false; // Indica si tenemos un prompt nativo disponible
  
  private subscriptions: Subscription[] = [];

  constructor(
    private pwaService: PwaService,
    private elementRef: ElementRef,
    private platform: Platform
  ) {
    console.log('[PWA-COMPONENT] Componente inicializado');
    
    // Verificar si ya tenemos un prompt guardado
    this.promptAvailable = !!(window as WindowWithPWA).deferredPrompt;
    
    // Exponemos públicamente el componente para depuración
    (window as WindowWithPWA).pwaDebug = {
      ...(window as WindowWithPWA).pwaDebug,
      component: this,
      showDialog: () => this.toggleDialogVisibility(true),
      hideDialog: () => this.toggleDialogVisibility(false),
      forceAndroid: () => { this.isAndroid = true; this.isIOS = false; },
      detection: {
        platform: this.platform,
        userAgent: navigator.userAgent
      }
    };
    
    // Detectar inmediatamente para evitar parpadeos
    this.detectPlatformWithCDK();
  }

  ngOnInit(): void {
    console.log('[PWA-COMPONENT] Iniciando componente PWA Install Dialog');
    
    // Mostrar información de detección en consola con más detalle
    console.log('[PWA-COMPONENT] Plataforma detectada con CDK:', { 
      android: this.isAndroid, 
      ios: this.isIOS, 
      mobile: this.isMobile,
      userAgent: navigator.userAgent,
      platform: navigator.platform
    });

    // Suscribirse al observable de mostrar prompt del servicio
    this.subscriptions.push(
      this.pwaService.showInstallPrompt$.subscribe(showPrompt => {
        console.log('[PWA-COMPONENT] showInstallPrompt$ emitió:', showPrompt);
        if (showPrompt) {
          // Mostrar el diálogo inmediatamente
          this.toggleDialogVisibility(true);
        } else {
          this.toggleDialogVisibility(false);
        }
      })
    );

    // Escuchar el evento personalizado para mostrar el prompt
    window.addEventListener('pwa-prompt-available', ((e: Event) => {
      console.log('[PWA-COMPONENT] Evento pwa-prompt-available recibido', e);
      this.promptAvailable = true;
      // Mostrar diálogo inmediatamente
      this.toggleDialogVisibility(true);
    }) as EventListener);

    // Escuchar eventos globales
    this.listenToGlobalEvents();
    
    // En dispositivos Android, forzar la visibilidad después de un breve retraso
    if (this.isAndroid) {
      setTimeout(() => {
        this.toggleDialogVisibility(true);
        console.log('[PWA-COMPONENT] Forzando mostrar diálogo en Android');
      }, this.DELAY_TIME);
    }
  }
  
  ngOnDestroy(): void {
    // Limpiar todas las suscripciones al destruir el componente
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  // Listener para el evento personalizado show-dialog
  @HostListener('show-dialog')
  onShowDialogEvent(): void {
    console.log('[PWA-COMPONENT] Evento show-dialog recibido en el componente');
    this.toggleDialogVisibility(true);
  }

  // Método para escuchar eventos globales
  private listenToGlobalEvents(): void {
    window.addEventListener('show-pwa-dialog', () => {
      console.log('[PWA-COMPONENT] Evento global show-pwa-dialog recibido');
      this.toggleDialogVisibility(true);
    });
    
    // Escuchar evento beforeinstallprompt directamente también
    window.addEventListener('beforeinstallprompt', (e: Event) => {
      console.log('[PWA-COMPONENT] Evento beforeinstallprompt capturado directamente');
      this.promptAvailable = true;
      // Impedir que se cierre
      e.preventDefault();
      
      // Mostrar diálogo
      this.toggleDialogVisibility(true);
    });
  }

  private detectPlatformWithCDK(): void {
    // Usar el servicio Platform de Angular CDK para detectar la plataforma
    this.isAndroid = this.platform.ANDROID;
    this.isIOS = this.platform.IOS;
    this.isMobile = this.isAndroid || this.isIOS || this.platform.WEBKIT;
    
    console.log('[PWA-COMPONENT] Detección con Angular CDK:', {
      ANDROID: this.platform.ANDROID,
      IOS: this.platform.IOS,
      SAFARI: this.platform.SAFARI,
      WEBKIT: this.platform.WEBKIT,
      userAgent: navigator.userAgent
    });
    
    // Detección adicional por User Agent en caso de que Angular CDK falle
    if (!this.isAndroid && /android/i.test(navigator.userAgent)) {
      console.log('[PWA-COMPONENT] Angular CDK falló en detectar Android, corrigiendo con User Agent');
      this.isAndroid = true;
      this.isMobile = true;
    }
    
    // Detección adicional para iOS por si acaso
    if (!this.isIOS && (/iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream)) {
      console.log('[PWA-COMPONENT] Angular CDK falló en detectar iOS, corrigiendo con User Agent');
      this.isIOS = true;
      this.isMobile = true;
    }
    
    // Si no se detectó ninguna plataforma móvil específica, usar user agent como respaldo
    if (!this.isMobile) {
      this.detectPlatformWithUserAgent();
    }
    
    // Detectar móvil por tamaño de pantalla como último recurso
    if (!this.isMobile && window.innerWidth <= 768) {
      this.isMobile = true;
      console.log('[PWA-COMPONENT] Pantalla de tamaño móvil detectada');
    }
  }

  private detectPlatformWithUserAgent(): void {
    const userAgent = navigator.userAgent || navigator.vendor || (window as WindowWithPWA).opera;
    
    console.log('[PWA-COMPONENT] User Agent:', userAgent);
    
    // Detectar Android
    if (/android/i.test(userAgent)) {
      this.isAndroid = true;
      this.isIOS = false;
      this.isMobile = true;
      console.log('[PWA-COMPONENT] Dispositivo Android detectado por User Agent');
    }
    
    // Detectar iOS
    if (/iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream) {
      this.isIOS = true;
      this.isAndroid = false;
      this.isMobile = true;
      console.log('[PWA-COMPONENT] Dispositivo iOS detectado por User Agent');
    }
  }

  // Método para mostrar u ocultar el diálogo
  public toggleDialogVisibility(show: boolean): void {
    console.log('[PWA-COMPONENT] ' + (show ? 'Mostrando' : 'Ocultando') + ' diálogo de instalación', {
      isAndroid: this.isAndroid,
      isIOS: this.isIOS,
      isMobile: this.isMobile,
      promptAvailable: this.promptAvailable
    });
    
    // En Android siempre permitimos mostrar, aún sin prompt disponible
    if (show && !this.promptAvailable && !this.isMobile && !this.isAndroid) {
      console.log('[PWA-COMPONENT] No hay prompt disponible ni estamos en móvil/Android, no mostrando diálogo');
      return;
    }
    
    this.showDialog = show;
    
    // Verificamos nuevamente después de un breve retraso
    setTimeout(() => {
      const dialogElement = document.querySelector('.pwa-install-dialog');
      const backdropElement = document.querySelector('.pwa-backdrop');
      
      console.log('[PWA-COMPONENT] Estado del diálogo después de toggle:', { 
        showDialog: this.showDialog,
        dialogVisible: !!dialogElement,
        backdropVisible: !!backdropElement,
        dialogStyle: dialogElement ? window.getComputedStyle(dialogElement).display : 'none',
        promptAvailable: this.promptAvailable,
        isAndroid: this.isAndroid,
        isIOS: this.isIOS
      });
      
      // Si debería estar visible pero no lo está, forzar visibilidad
      if (show && dialogElement && window.getComputedStyle(dialogElement).display === 'none') {
        (dialogElement as HTMLElement).style.display = 'block';
        console.log('[PWA-COMPONENT] Forzando visibilidad del diálogo');
      }
    }, 100);
  }

  public installPwa(): void {
    console.log('[PWA-COMPONENT] Iniciando instalación de PWA');
    
    // Usar el servicio PWA para la instalación
    this.pwaService.installPwa()
      .then((installed: boolean) => {
        console.log('[PWA-COMPONENT] Instalación completada:', installed);
        if (installed) {
          // Si la instalación fue exitosa, cerrar el diálogo
          this.toggleDialogVisibility(false);
        }
      })
      .catch((error: Error) => {
        console.error('[PWA-COMPONENT] Error en la instalación:', error);
      });
  }
} 