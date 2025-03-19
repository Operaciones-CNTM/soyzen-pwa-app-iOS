import { Injectable, NgZone } from '@angular/core';
import { Platform } from '@angular/cdk/platform';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class PwaInstallService {
  private deferredPromptEvent: any = null;
  private deferredPromptSubject = new BehaviorSubject<any>(null);
  private dialogShownSubject = new BehaviorSubject<boolean>(false);
  private installedPWA = false;

  // Observable público para el evento deferredPrompt
  public deferredPrompt$ = this.deferredPromptSubject.asObservable();
  // Observable público para el estado del diálogo
  public dialogShown$ = this.dialogShownSubject.asObservable();
  
  // Exponer para debugging
  public pwaServiceDebug: any = {};

  constructor(
    private platform: Platform,
    private ngZone: NgZone
  ) {
    console.log('[PWA-Service] Inicializando servicio PWA...');
    
    // Verificar si ya está instalada
    this.checkIfPwaInstalled();
    
    // Monitorear standalone mode
    this.monitorStandaloneMode();
    
    // Capturar evento beforeinstallprompt global
    this.setupBeforeInstallPromptListener();
    
    // Exponer métodos para debugging
    this.exposeDebugMethods();
  }
  
  // Método para capturar evento beforeinstallprompt
  private setupBeforeInstallPromptListener(): void {
    console.log('[PWA-Service] Configurando listener para beforeinstallprompt');
    
    window.addEventListener('beforeinstallprompt', (e: any) => {
      // Prevenir el comportamiento por defecto (algunos navegadores)
      e.preventDefault();
      
      console.log('[PWA-Service] ⚡ Evento beforeinstallprompt capturado:', e);
      console.log('[PWA-Service] isTrusted:', e.isTrusted);
      console.log('[PWA-Service] Tiene método prompt:', typeof e.prompt === 'function');
      console.log('[PWA-Service] Tiene propiedad userChoice:', typeof e.userChoice === 'object');
      
      // Verificar si el evento es válido
      if (this.isValidPromptEvent(e)) {
        this.ngZone.run(() => {
          console.log('[PWA-Service] Evento beforeinstallprompt válido guardado');
          
          // Guarda el evento para usarlo más tarde
          this.deferredPromptEvent = e;
          this.deferredPromptSubject.next(e);
          
          // Logging adicional para debugging
          this.logEventDetails(e);
        });
      } else {
        console.warn('[PWA-Service] Evento beforeinstallprompt NO es válido:', e);
      }
    });
    
    console.log('[PWA-Service] Listener configurado correctamente');
  }
  
  // Método para verificar si un evento prompt es válido
  private isValidPromptEvent(e: any): boolean {
    if (!e) return false;
    
    try {
      return typeof e.prompt === 'function' && 
             typeof e.userChoice === 'object' &&
             typeof e.userChoice.then === 'function';
    } catch (error) {
      console.error('[PWA-Service] Error al validar evento:', error);
      return false;
    }
  }
  
  // Método para logging detallado del evento
  private logEventDetails(e: any): void {
    try {
      console.log('[PWA-Service] Detalles del evento:');
      console.log('- Tipo:', e.type);
      console.log('- Confiable (isTrusted):', e.isTrusted);
      console.log('- Plataformas:', e.platforms || 'No disponible');
      console.log('- userChoice disponible:', !!e.userChoice);
      console.log('- prompt es función:', typeof e.prompt === 'function');
    } catch (error) {
      console.error('[PWA-Service] Error al hacer log de detalles:', error);
    }
  }
  
  // Monitorear si la PWA ya está en modo standalone
  private monitorStandaloneMode(): void {
    try {
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches || 
                          (window.navigator as any).standalone === true;
      
      console.log('[PWA-Service] ¿Está en modo standalone?', isStandalone);
      
      if (isStandalone) {
        this.installedPWA = true;
        this.markAsInstalled();
      }
      
      // Monitorear cambios en el display-mode
      window.matchMedia('(display-mode: standalone)').addEventListener('change', (e) => {
        this.ngZone.run(() => {
          console.log('[PWA-Service] Cambio en display-mode detectado:', e.matches);
          if (e.matches) {
            this.installedPWA = true;
            this.markAsInstalled();
          }
        });
      });
    } catch (error) {
      console.error('[PWA-Service] Error al monitorear modo standalone:', error);
    }
  }
  
  // Comprobar si la PWA ya está instalada
  private checkIfPwaInstalled(): void {
    try {
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches || 
                           (window.navigator as any).standalone === true;
      
      const isMarkedAsInstalled = localStorage.getItem('pwa-installed') === 'true';
      
      this.installedPWA = isStandalone || isMarkedAsInstalled;
      
      console.log('[PWA-Service] Verificación inicial:');
      console.log('- ¿Está en modo standalone?', isStandalone);
      console.log('- ¿Está marcada como instalada?', isMarkedAsInstalled);
      console.log('- Estado final installedPWA:', this.installedPWA);
    } catch (error) {
      console.error('[PWA-Service] Error al verificar instalación:', error);
    }
  }
  
  // Mostrar diálogo de instalación
  public showDialog(): void {
    console.log('[PWA-Service] Solicitando mostrar diálogo, installedPWA:', this.installedPWA);
    
    if (this.installedPWA) {
      console.log('[PWA-Service] PWA ya instalada, no se muestra el diálogo');
      return;
    }
    
    this.ngZone.run(() => {
      console.log('[PWA-Service] Mostrando diálogo...');
      this.dialogShownSubject.next(true);
    });
  }
  
  // Forzar mostrar el diálogo sin validaciones
  public forceShowDialog(): void {
    this.ngZone.run(() => {
      console.log('[PWA-Service] Forzando mostrar diálogo sin validaciones');
      this.dialogShownSubject.next(true);
    });
  }
  
  // Ocultar diálogo
  public hideDialog(): void {
    this.ngZone.run(() => {
      console.log('[PWA-Service] Ocultando diálogo');
      this.dialogShownSubject.next(false);
    });
  }
  
  // Descartar diálogo permanentemente
  public dismissDialog(permanently: boolean = false): void {
    this.ngZone.run(() => {
      console.log('[PWA-Service] Descartando diálogo, permanentemente:', permanently);
      
      this.dialogShownSubject.next(false);
      
      if (permanently) {
        localStorage.setItem('pwa-install-dismissed', 'true');
      }
    });
  }
  
  // Marcar como instalada
  public markAsInstalled(): void {
    this.ngZone.run(() => {
      console.log('[PWA-Service] Marcando PWA como instalada');
      localStorage.setItem('pwa-installed', 'true');
      this.installedPWA = true;
      this.hideDialog();
    });
  }
  
  // Comprobar si el diálogo ha sido descartado permanentemente
  public isDialogDismissed(): boolean {
    return localStorage.getItem('pwa-install-dismissed') === 'true';
  }
  
  // Comprobar si la PWA está instalada
  public isPwaInstalled(): boolean {
    // Actualizar el estado antes de devolver
    this.checkIfPwaInstalled();
    return this.installedPWA;
  }
  
  // Obtener el evento deferredPrompt actual
  public getDeferredPrompt(): any {
    return this.deferredPromptEvent;
  }
  
  // Mostrar el diálogo nativo del sistema
  public showNativePrompt(): Promise<any> {
    console.log('[PWA-Service] Intentando mostrar diálogo nativo, evento:', this.deferredPromptEvent);
    
    return new Promise((resolve, reject) => {
      if (!this.deferredPromptEvent || typeof this.deferredPromptEvent.prompt !== 'function') {
        console.error('[PWA-Service] No hay un evento deferredPrompt válido disponible');
        reject(new Error('No hay un evento deferredPrompt válido disponible'));
        return;
      }
      
      try {
        // Mostrar el diálogo nativo
        this.deferredPromptEvent.prompt()
          .then(() => {
            // Esperar la elección del usuario
            return this.deferredPromptEvent.userChoice;
          })
          .then((choiceResult: any) => {
            console.log('[PWA-Service] Resultado de userChoice:', choiceResult);
            
            if (choiceResult.outcome === 'accepted') {
              console.log('[PWA-Service] Usuario aceptó instalar la PWA');
              this.markAsInstalled();
              resolve({ installed: true, outcome: 'accepted' });
            } else {
              console.log('[PWA-Service] Usuario rechazó instalar la PWA');
              resolve({ installed: false, outcome: 'dismissed' });
            }
            
            // Limpiar el evento después de usarlo
            this.clearDeferredPrompt();
          })
          .catch((error: any) => {
            console.error('[PWA-Service] Error en el flujo de instalación:', error);
            reject(error);
          });
      } catch (error) {
        console.error('[PWA-Service] Error al mostrar diálogo nativo:', error);
        reject(error);
      }
    });
  }
  
  // Limpiar el evento deferredPrompt
  public clearDeferredPrompt(): void {
    console.log('[PWA-Service] Limpiando evento deferredPrompt');
    this.deferredPromptEvent = null;
    this.deferredPromptSubject.next(null);
  }
  
  // Exponer métodos para debugging
  private exposeDebugMethods(): void {
    try {
      this.pwaServiceDebug = {
        getDeferredPrompt: () => this.deferredPromptEvent,
        checkStatus: () => {
          const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
          const isInstalled = localStorage.getItem('pwa-installed') === 'true';
          const isDismissed = localStorage.getItem('pwa-install-dismissed') === 'true';
          
          console.log('[PWA-Service Debug] Estado PWA:');
          console.log('- En modo standalone:', isStandalone);
          console.log('- Marcada como instalada:', isInstalled);
          console.log('- Diálogo descartado:', isDismissed);
          console.log('- Variable interna installedPWA:', this.installedPWA);
          console.log('- Evento deferredPrompt disponible:', !!this.deferredPromptEvent);
          
          if (this.deferredPromptEvent) {
            console.log('- Detalles del evento:', {
              hasPrompt: typeof this.deferredPromptEvent.prompt === 'function',
              hasUserChoice: typeof this.deferredPromptEvent.userChoice === 'object',
              platforms: this.deferredPromptEvent.platforms || []
            });
          }
          
          return {
            isStandalone,
            isInstalled,
            isDismissed,
            installedPWA: this.installedPWA,
            hasDeferredPrompt: !!this.deferredPromptEvent
          };
        },
        resetState: () => {
          localStorage.removeItem('pwa-installed');
          localStorage.removeItem('pwa-install-dismissed');
          console.log('[PWA-Service Debug] Estado reseteado');
        },
        forceShowDialog: () => {
          this.forceShowDialog();
          return 'Diálogo forzado a mostrarse';
        },
        showNativePrompt: () => {
          if (this.deferredPromptEvent) {
            this.showNativePrompt()
              .then(result => console.log('[PWA-Service Debug] Resultado de instalación:', result))
              .catch(error => console.error('[PWA-Service Debug] Error en instalación:', error));
            return 'Intentando mostrar diálogo nativo';
          } else {
            return 'No hay evento de instalación disponible';
          }
        }
      };
      
      // Exponer al ámbito global para pruebas en consola
      (window as any).pwaServiceDebug = this.pwaServiceDebug;
      
      console.log('[PWA-Service] Métodos de debug disponibles en window.pwaServiceDebug');
    } catch (error) {
      console.error('[PWA-Service] Error al exponer métodos de debug:', error);
    }
  }
} 