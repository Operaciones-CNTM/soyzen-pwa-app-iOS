import { Component, OnInit, OnDestroy, ChangeDetectorRef, NgZone, ElementRef, HostListener } from '@angular/core';
import { PwaInstallService } from '../../services/pwa-install.service';
import { Subscription } from 'rxjs';
import { Platform } from '@angular/cdk/platform';
import { isPlatformBrowser } from '@angular/common';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-pwa-install-dialog',
  templateUrl: './pwa-install-dialog.component.html',
  styleUrls: ['./pwa-install-dialog.component.scss'],
  standalone: true,
  imports: [CommonModule, MatIconModule]
})
export class PwaInstallDialogComponent implements OnInit, OnDestroy {
  showDialog = false;
  isIos = false;
  isAndroid = false;
  isMobile = false;
  private deferredPrompt: any = null;
  private subscriptions: Subscription[] = [];
  private readonly DELAY_TIME = 35000; // 35 segundos como solicitado
  
  // Escuchar evento personalizado en el host del componente
  @HostListener('show-dialog', ['$event'])
  onShowDialogEvent(event: CustomEvent) {
    console.log('[Componente] Recibido evento show-dialog:', event);
    this.ngZone.run(() => {
      this.showDialog = true;
      this.changeDetectorRef.detectChanges();
      console.log('[Componente] Diálogo mostrado por evento personalizado');
    });
  }
  
  constructor(
    private pwaInstallService: PwaInstallService,
    private platform: Platform,
    private changeDetectorRef: ChangeDetectorRef,
    private ngZone: NgZone,
    private elementRef: ElementRef
  ) {
    this.isIos = this.platform.IOS;
    this.isAndroid = this.platform.ANDROID;
    
    console.log('[PWA Debug] Componente inicializado con:', {
      isAndroid: this.isAndroid,
      isIos: this.isIos
    });
    
    // Capturar el evento beforeinstallprompt a nivel de componente para redundancia
    window.addEventListener('beforeinstallprompt', (e: any) => {
      e.preventDefault();
      
      console.log('[Componente] Evento beforeinstallprompt capturado, analizando...', e);
      console.log('[Componente] isTrusted:', e.isTrusted);
      console.log('[Componente] Tiene método prompt:', typeof e.prompt === 'function');
      console.log('[Componente] Tiene propiedad userChoice:', typeof e.userChoice === 'object');
      
      // Verificación completa del evento
      if (e && 
          typeof e.prompt === 'function' && 
          typeof e.userChoice === 'object' && 
          typeof e.userChoice.then === 'function') {
        
        console.log('[Componente] Evento válido capturado directamente por el componente');
        
        try {
          this.ngZone.run(() => {
            // Guardar el evento original directamente, no una copia
            this.deferredPrompt = e;
            
            this.changeDetectorRef.detectChanges();
            
            if (this.isAndroid) {
              console.log('[Componente] Android detectado, preparando para mostrar diálogo...');
            }
          });
        } catch (error) {
          console.error('[Componente] Error al procesar el evento:', error);
        }
      } else {
        console.warn('[Componente] Evento capturado NO es válido');
        console.warn('[Componente] Detalles del evento no válido:', {
          hasPrompt: typeof e.prompt === 'function',
          hasUserChoice: typeof e.userChoice === 'object',
          hasUserChoiceThen: e.userChoice && typeof e.userChoice.then === 'function',
          isTrusted: e.isTrusted
        });
      }
    });
    
    // Escuchar eventos adicionales para forzar el diálogo
    this.listenToGlobalEvents();
  }

  // Escuchar eventos a nivel global
  private listenToGlobalEvents() {
    window.addEventListener('show-pwa-dialog', () => {
      console.log('[Componente] Evento global show-pwa-dialog recibido');
      this.ngZone.run(() => {
        this.showDialog = true;
        this.changeDetectorRef.detectChanges();
        console.log('[Componente] Diálogo mostrado por evento global');
      });
    });
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platform)) {
      console.log('[PWA Debug] ngOnInit ejecutado');
      this.detectPlatform();
      
      // Agregar logs específicos sobre la detección de plataforma
      console.log('[PWA Debug] Estado de detección de plataforma:', {
        isAndroid: this.isAndroid,
        isIos: this.isIos,
        isMobile: this.isMobile,
        innerWidth: window.innerWidth
      });
      
      // Suscribirse al evento deferredPrompt del servicio
      this.subscriptions.push(
        this.pwaInstallService.deferredPrompt$.subscribe(prompt => {
          console.log('[Componente] Recibido prompt del servicio:', prompt);
          
          if (prompt && 
              typeof prompt.prompt === 'function' && 
              typeof prompt.userChoice === 'object' &&
              typeof prompt.userChoice.then === 'function') {
            
            console.log('[Componente] El prompt recibido del servicio es válido');
            this.deferredPrompt = prompt;
          }
        }),
        
        this.pwaInstallService.dialogShown$.subscribe(shown => {
          console.log('[Componente] Estado de dialogShown cambiado:', shown);
          this.ngZone.run(() => {
            this.showDialog = shown;
            this.changeDetectorRef.detectChanges();
          });
        })
      );
      
      // FORZAR isMobile para pruebas
      this.isMobile = true;
      console.log('[PWA Debug] Forzando isMobile a true para pruebas');
      
      // Solo mostramos el diálogo después del tiempo establecido si estamos en un dispositivo móvil
      if (this.isMobile) {
        console.log(`[Componente] Dispositivo móvil detectado, mostraremos el diálogo después de ${this.DELAY_TIME/1000} segundos`);
        
        // También programar una comprobación rápida para verificar si el evento beforeinstallprompt se ha capturado
        setTimeout(() => {
          console.log('[PWA Debug] Verificando estado del prompt después de 5 segundos:', {
            hasDeferredPrompt: !!this.deferredPrompt,
            promptIsValid: this.isValidPrompt(this.deferredPrompt),
            servicePrompt: !!this.pwaInstallService.getDeferredPrompt()
          });
        }, 5000);
        
        // Para pruebas: Mostrar el diálogo después de solo 5 segundos para verificar que funciona
        setTimeout(() => {
          console.log('[PWA Debug] PRUEBAS: Mostrando diálogo después de 5 segundos');
          this.showDialog = true;
          this.changeDetectorRef.detectChanges();
        }, 5000);
        
        // Mantener el timer original también
        setTimeout(() => {
          console.log('[Componente] Timer de 35 segundos completado, verificando condiciones para mostrar diálogo');
          this.checkAndShowDialog();
        }, this.DELAY_TIME);
      } else {
        console.log('[Componente] No es un dispositivo móvil, no mostraremos el diálogo automáticamente');
      }
    }
  }
  
  detectPlatform(): void {
    // Detectar dispositivos iOS y Android
    const userAgent = navigator.userAgent || navigator.vendor;
    
    // Detectar iOS
    this.isIos = /iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream;
    
    // Detectar Android
    this.isAndroid = /Android/i.test(userAgent);
    
    // Detectar si es un dispositivo móvil en general - forzarlo a true para tests
    this.isMobile = true; // Siempre true para pruebas
    
    console.log('[PWA Debug] Plataforma detectada:', {
      isAndroid: this.isAndroid,
      isIos: this.isIos,
      isMobile: this.isMobile,
      userAgent: userAgent,
      innerWidth: window.innerWidth
    });
  }
  
  checkAndShowDialog(): void {
    console.log('[Componente] Verificando condiciones para mostrar diálogo');
    
    // No mostrar si ya está instalada
    if (this.isPwaInstalled()) {
      console.log('[Componente] PWA ya instalada, no se muestra el diálogo');
      return;
    }
    
    // No mostrar si el usuario lo ha descartado permanentemente
    if (localStorage.getItem('pwa-install-dismissed') === 'true') {
      console.log('[Componente] Usuario ya descartó el diálogo, no se muestra');
      return;
    }
    
    // Mostrar el diálogo si estamos en un dispositivo móvil
    if (this.isMobile) {
      console.log('[Componente] Mostrando diálogo en dispositivo móvil');
      this.showDialog = true;
      this.changeDetectorRef.detectChanges();
    }
  }
  
  isValidPrompt(prompt: any): boolean {
    if (!prompt) return false;
    
    try {
      return typeof prompt.prompt === 'function' && 
             typeof prompt.userChoice === 'object' &&
             typeof prompt.userChoice.then === 'function';
    } catch (error) {
      console.error('[Componente] Error al validar el prompt:', error);
      return false;
    }
  }
  
  isPwaInstalled(): boolean {
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || 
                        window.matchMedia('(display-mode: fullscreen)').matches || 
                        (window.navigator as any).standalone === true;
    const isMarkedAsInstalled = localStorage.getItem('pwa-installed') === 'true';
    
    return isStandalone || isMarkedAsInstalled;
  }

  installPwa(): void {
    console.log('[Componente] Intentando instalar PWA...');
    
    try {
      // 1. Primero intentamos usar el evento deferredPrompt del servicio
      const servicePrompt = this.pwaInstallService.getDeferredPrompt();
      if (servicePrompt && typeof servicePrompt.prompt === 'function') {
        console.log('[Componente] Usando evento nativo del servicio');
        
        // Ocultar nuestro diálogo para evitar superposición
        this.showDialog = false;
        this.changeDetectorRef.detectChanges();
        
        // Mostrar el diálogo nativo
        servicePrompt.prompt()
          .then(() => {
            console.log('[Componente] Diálogo nativo mostrado');
            return servicePrompt.userChoice;
          })
          .then((choiceResult: any) => {
            console.log('[Componente] Resultado de userChoice:', choiceResult);
            
            if (choiceResult && choiceResult.outcome === 'accepted') {
              console.log('[Componente] Usuario aceptó instalar la PWA');
              this.pwaInstallService.markAsInstalled();
            } else {
              console.log('[Componente] Usuario rechazó instalar la PWA');
            }
          })
          .catch((error: any) => {
            console.error('[Componente] Error en la instalación nativa:', error);
            // Volver a mostrar nuestro diálogo en caso de error
            this.showDialog = true;
            this.changeDetectorRef.detectChanges();
          });
        
        return;
      }
      
      // 2. Si no hay evento en el servicio, intentamos usar el nuestro
      if (this.deferredPrompt && typeof this.deferredPrompt.prompt === 'function') {
        console.log('[Componente] Usando evento capturado por el componente');
        
        // Ocultar nuestro diálogo para evitar superposición
        this.showDialog = false;
        this.changeDetectorRef.detectChanges();
        
        // Mostrar el diálogo nativo
        this.deferredPrompt.prompt()
          .then(() => {
            console.log('[Componente] Diálogo nativo mostrado');
            return this.deferredPrompt.userChoice;
          })
          .then((choiceResult: any) => {
            console.log('[Componente] Resultado de userChoice:', choiceResult);
            
            if (choiceResult && choiceResult.outcome === 'accepted') {
              console.log('[Componente] Usuario aceptó instalar la PWA');
              localStorage.setItem('pwa-installed', 'true');
            } else {
              console.log('[Componente] Usuario rechazó instalar la PWA');
            }
            
            this.deferredPrompt = null;
          })
          .catch((error: any) => {
            console.error('[Componente] Error durante la instalación:', error);
            // Volver a mostrar nuestro diálogo en caso de error
            this.showDialog = true;
            this.changeDetectorRef.detectChanges();
          });
        
        return;
      }
      
      // 3. Si no tenemos un prompt válido, mostrar instrucciones manuales
      console.warn('[Componente] No hay un evento de instalación válido disponible');
      
      if (this.isAndroid) {
        alert('Para instalar esta aplicación, toca los tres puntos (⋮) en la parte superior del navegador y selecciona "Instalar aplicación" o "Añadir a pantalla de inicio".');
      } else if (this.isIos) {
        alert('Para instalar esta aplicación en iOS, toca el ícono de compartir y selecciona "Añadir a pantalla de inicio".');
      } else {
        alert('Para instalar esta aplicación, usa la opción "Instalar" o "Añadir a pantalla de inicio" en el menú de tu navegador.');
      }
      
      this.closeDialog();
    } catch (error) {
      console.error('[Componente] Error general al intentar instalar:', error);
      alert('Ocurrió un error al intentar instalar la aplicación. Por favor, instala manualmente desde el menú del navegador.');
      this.closeDialog();
    }
  }

  closeDialog(): void {
    this.showDialog = false;
    this.changeDetectorRef.detectChanges();
    this.pwaInstallService.hideDialog();
  }

  dismissDialog(): void {
    this.showDialog = false;
    this.changeDetectorRef.detectChanges();
    this.pwaInstallService.dismissDialog(true);
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }
} 