import { Injectable } from '@angular/core';
import { Subject, Observable, BehaviorSubject } from 'rxjs';
import { Platform } from '@angular/cdk/platform';

@Injectable({
  providedIn: 'root'
})
export class PwaService {
  private deferredPrompt: any;
  
  // Observable para notificar a componentes cuando el prompt está disponible
  private showInstallPromptSubject = new BehaviorSubject<boolean>(false);
  public showInstallPrompt$ = this.showInstallPromptSubject.asObservable();
  
  // Propiedades para detectar plataformas (mantener para compatibilidad)
  public isIos: boolean = false;
  public isAndroid: boolean = false;
  public standaloneMode: boolean = false;

  constructor(private platform: Platform) {
    // Detectar plataforma
    this.detectPlatform();
    
    // Verificar si está en modo standalone
    this.standaloneMode = this.isInStandaloneMode();
    
    // Capturar el evento beforeinstallprompt
    window.addEventListener('beforeinstallprompt', (event: Event) => {
      event.preventDefault();
      this.deferredPrompt = event;
      
      // Guardar en window para acceso global
      window.deferredPrompt = event;
      
      // Notificar a los componentes que pueden mostrar el botón de instalación
      this.showInstallPromptSubject.next(true);
      
      // Disparar evento para componentes que escuchan eventos DOM
      window.dispatchEvent(new CustomEvent('pwa-prompt-available'));
    });
    
    // Escuchar cuando la app ha sido instalada
    window.addEventListener('appinstalled', () => {
      this.showInstallPromptSubject.next(false);
      this.deferredPrompt = null;
    });
  }
  
  /**
   * Detectar la plataforma del usuario
   */
  private detectPlatform(): void {
    this.isIos = this.platform.IOS;
    this.isAndroid = this.platform.ANDROID;
  }
  
  /**
   * Verificar si la app está en modo standalone (instalada)
   */
  private isInStandaloneMode(): boolean {
    const standaloneiOS = (window.navigator as any).standalone === true;
    const standaloneOther = window.matchMedia('(display-mode: standalone)').matches ||
                           window.matchMedia('(display-mode: fullscreen)').matches ||
                           window.matchMedia('(display-mode: minimal-ui)').matches;
    return standaloneiOS || standaloneOther;
  }

  /**
   * Obtener el evento de instalación guardado
   */
  getPromptEvent() {
    return this.deferredPrompt;
  }
  
  /**
   * Verificar si puede mostrarse el prompt de instalación
   */
  canPromptForInstallation(): Observable<boolean> {
    return new BehaviorSubject<boolean>(!!this.deferredPrompt).asObservable();
  }

  /**
   * Mostrar el diálogo de instalación de PWA
   */
  showInstallPrompt(): void {
    this.showInstallPromptSubject.next(true);
  }

  /**
   * Instalar la PWA usando el prompt nativo
   */
  async installPwa(): Promise<boolean> {
    if (this.deferredPrompt) {
      try {
        // Invocar directamente el prompt nativo
        this.deferredPrompt.prompt();
        
        // Esperar a la elección del usuario
        const { outcome } = await this.deferredPrompt.userChoice;
        
        if (outcome === 'accepted') {
          this.deferredPrompt = null;
          window.deferredPrompt = null;
          this.showInstallPromptSubject.next(false);
          return true;
        } else {
          return false;
        }
      } catch (error) {
        console.error('[PWA-SERVICE] Error al mostrar el prompt:', error);
        return false;
      } finally {
        this.deferredPrompt = null;
      }
    } else {
      // No mostrar instrucciones manuales, simplemente retornar false
      return false;
    }
  }
} 