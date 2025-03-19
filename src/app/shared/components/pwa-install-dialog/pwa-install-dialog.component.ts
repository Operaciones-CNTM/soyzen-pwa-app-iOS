import { Component, ElementRef, HostListener, OnInit } from '@angular/core';
import { PwaService } from '../../services/pwa.service';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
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
export class PwaInstallDialogComponent implements OnInit {
  private readonly DELAY_TIME = 2000; // 2 segundos para pruebas inmediatas
  public showDialog: boolean = false; // Variable para controlar la visibilidad del diálogo
  public isAndroid: boolean = true; // Forzado a true para solucionar el problema
  public isIOS: boolean = false;
  public isMobile: boolean = true; // Forzado a true para pruebas
  public promptAvailable: boolean = false; // Indica si tenemos un prompt nativo disponible

  constructor(
    private pwaService: PwaService,
    private elementRef: ElementRef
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
    
    // Detectar plataforma y guardar resultado
    this.detectPlatform();
    console.log('[PWA-COMPONENT] Plataforma detectada:', { 
      android: this.isAndroid, 
      ios: this.isIOS, 
      mobile: this.isMobile 
    });

    // Escuchar el evento personalizado que indica que hay un prompt disponible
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

  private detectPlatform(): void {
    const userAgent = navigator.userAgent || navigator.vendor || (window as WindowWithPWA).opera;
    
    console.log('[PWA-COMPONENT] User Agent:', userAgent);
    
    // Detectar Android
    if (/android/i.test(userAgent)) {
      this.isAndroid = true;
      this.isIOS = false;
      this.isMobile = true;
      console.log('[PWA-COMPONENT] Dispositivo Android detectado');
    }
    
    // Detectar iOS
    if (/iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream) {
      this.isIOS = true;
      this.isAndroid = false;
      this.isMobile = true;
      console.log('[PWA-COMPONENT] Dispositivo iOS detectado');
    }
    
    // Detectar móvil por tamaño de pantalla como backup
    if (window.innerWidth <= 768) {
      this.isMobile = true;
      console.log('[PWA-COMPONENT] Pantalla de tamaño móvil detectada');
    }

    console.log('[PWA-COMPONENT] Detección de plataforma completada:', { 
      android: this.isAndroid, 
      ios: this.isIOS, 
      mobile: this.isMobile 
    });
  }

  // Método para mostrar u ocultar el diálogo
  public toggleDialogVisibility(show: boolean): void {
    console.log('[PWA-COMPONENT] ' + (show ? 'Mostrando' : 'Ocultando') + ' diálogo de instalación');
    this.showDialog = show;
    
    // Verificamos nuevamente después de un breve retraso
    setTimeout(() => {
      console.log('[PWA-COMPONENT] Estado del diálogo después de toggle:', { 
        showDialog: this.showDialog,
        dialogVisible: !!document.querySelector('.pwa-install-dialog'),
        backdropVisible: !!document.querySelector('.pwa-backdrop'),
        promptAvailable: this.promptAvailable
      });
    }, 500);
  }

  public installPwa(): void {
    console.log('[PWA-COMPONENT] Iniciando instalación de PWA');
    
    // Utilizar la función global definida en index.html para instalar directamente
    const windowWithPWA = window as WindowWithPWA;
    if (windowWithPWA.installPwa && typeof windowWithPWA.installPwa === 'function') {
      console.log('[PWA-COMPONENT] Usando función global installPwa() para instalar directamente');
      windowWithPWA.installPwa();
      // Cerrar nuestro diálogo para que se vea el diálogo nativo
      this.toggleDialogVisibility(false);
    } else {
      console.log('[PWA-COMPONENT] Función global no disponible, usando servicio');
      // Usar el servicio como respaldo
      this.pwaService.installPwa()
        .then((installed: boolean) => {
          console.log('[PWA-COMPONENT] Instalación completada:', installed);
          if (installed) {
            this.toggleDialogVisibility(false);
          }
        })
        .catch((error: Error) => {
          console.error('[PWA-COMPONENT] Error en la instalación:', error);
        });
    }
  }
} 