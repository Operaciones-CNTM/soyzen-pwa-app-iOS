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
  private readonly DELAY_TIME = 2000; // 2 segundos para pruebas inmediatas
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
      forceAndroid: () => { this.isAndroid = true; this.isIOS = false; }
    };
  }

  ngOnInit(): void {
    console.log('[PWA-COMPONENT] Iniciando componente PWA Install Dialog');
    
    // Detectar plataforma usando la clase Platform de Angular CDK
    this.detectPlatformWithCDK();
    
    // Mostrar información de detección en consola
    console.log('[PWA-COMPONENT] Plataforma detectada con CDK:', { 
      android: this.isAndroid, 
      ios: this.isIOS, 
      mobile: this.isMobile 
    });

    // Suscribirse al observable de mostrar prompt del servicio
    this.subscriptions.push(
      this.pwaService.showInstallPrompt$.subscribe(showPrompt => {
        console.log('[PWA-COMPONENT] showInstallPrompt$ emitió:', showPrompt);
        if (showPrompt) {
          // Mostrar el diálogo automáticamente después de un breve retraso
          setTimeout(() => {
            this.toggleDialogVisibility(true);
          }, this.DELAY_TIME);
        } else {
          this.toggleDialogVisibility(false);
        }
      })
    );

    // Escuchar el evento personalizado para mostrar el prompt
    window.addEventListener('pwa-prompt-available', ((e: Event) => {
      console.log('[PWA-COMPONENT] Evento pwa-prompt-available recibido', e);
      const customEvent = e as CustomEvent;
      this.promptAvailable = true;
      // Mostrar diálogo automáticamente después de un breve retraso
      setTimeout(() => {
        this.toggleDialogVisibility(true);
      }, this.DELAY_TIME);
    }) as EventListener);

    // Escuchar eventos globales
    this.listenToGlobalEvents();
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
      WEBKIT: this.platform.WEBKIT
    });
    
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
    console.log('[PWA-COMPONENT] ' + (show ? 'Mostrando' : 'Ocultando') + ' diálogo de instalación');
    
    // Si estamos pidiendo mostrar el diálogo, verificar que hay un prompt disponible
    // o estamos en una plataforma móvil que puede instalar manualmente
    if (show && !this.promptAvailable && !this.isMobile) {
      console.log('[PWA-COMPONENT] No hay prompt disponible ni estamos en móvil, no mostrando diálogo');
      return;
    }
    
    this.showDialog = show;
    
    // Verificamos nuevamente después de un breve retraso
    setTimeout(() => {
      console.log('[PWA-COMPONENT] Estado del diálogo después de toggle:', { 
        showDialog: this.showDialog,
        dialogVisible: !!document.querySelector('.pwa-install-dialog'),
        backdropVisible: !!document.querySelector('.pwa-backdrop'),
        promptAvailable: this.promptAvailable,
        isAndroid: this.isAndroid,
        isIOS: this.isIOS
      });
    }, 500);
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