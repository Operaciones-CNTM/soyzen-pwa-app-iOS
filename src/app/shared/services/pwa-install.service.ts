import { Injectable, Inject, PLATFORM_ID, NgZone } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class PwaInstallService {
  private deferredPromptSubject = new BehaviorSubject<any>(null);
  public deferredPrompt$ = this.deferredPromptSubject.asObservable();
  
  private dialogShownSubject = new BehaviorSubject<boolean>(false);
  public dialogShown$ = this.dialogShownSubject.asObservable();
  
  private hasUserDismissedSubject = new BehaviorSubject<boolean>(false);
  public hasUserDismissed$ = this.hasUserDismissedSubject.asObservable();
  
  private isMobileDevice = false;
  private installedPWA = false;
  
  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private ngZone: NgZone
  ) {
    if (isPlatformBrowser(this.platformId)) {
      // Detectar si es un dispositivo móvil
      this.detectMobileDevice();
      
      // Comprobar si el usuario ya ha descartado el diálogo
      const hasUserDismissed = localStorage.getItem('pwa-install-dismissed');
      if (hasUserDismissed === 'true') {
        this.hasUserDismissedSubject.next(true);
      }

      // Comprobar si la PWA ya está instalada
      this.installedPWA = this.isPwaInstalled();
      if (this.installedPWA) {
        localStorage.setItem('pwa-installed', 'true');
      }

      // Escuchar el evento beforeinstallprompt a nivel global
      this.setupBeforeInstallPromptListener();

      // También comprobar si está en modo standalone o si fue instalada anteriormente
      window.addEventListener('appinstalled', (e) => {
        console.log('App agregada a la pantalla de inicio', e);
        this.ngZone.run(() => {
          this.markAsInstalled();
        });
      });
    }
  }
  
  setupBeforeInstallPromptListener() {
    window.addEventListener('beforeinstallprompt', (e: any) => {
      // Prevenir el comportamiento por defecto
      e.preventDefault();
      
      // Verificar que el evento tenga el método prompt
      if (e && typeof e.prompt === 'function' && typeof e.userChoice === 'object') {
        console.log('[Service] Evento beforeinstallprompt válido capturado', e);
        
        // Guardar el evento
        this.ngZone.run(() => {
          this.setDeferredPrompt(e);
        });
      } else {
        console.warn('[Service] Evento beforeinstallprompt capturado pero no es válido o no tiene método prompt', e);
      }
    });
  }
  
  detectMobileDevice(): void {
    // Detectar dispositivos móviles basado en el ancho de la ventana o user agent
    const userAgent = navigator.userAgent || navigator.vendor;
    this.isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent) || 
                         (window.innerWidth <= 768);
  }
  
  isMobile(): boolean {
    return this.isMobileDevice;
  }
  
  isPwaInstalled(): boolean {
    if (window.matchMedia('(display-mode: standalone)').matches || 
        window.matchMedia('(display-mode: fullscreen)').matches || 
        window.matchMedia('(display-mode: minimal-ui)').matches) {
      return true;
    }
    
    // Comprobar si el usuario ha marcado la app como instalada previamente
    return localStorage.getItem('pwa-installed') === 'true';
  }
  
  setDeferredPrompt(event: any): void {
    // Verificar que el evento sea válido antes de guardarlo
    if (event && typeof event.prompt === 'function') {
      console.log('[Service] Guardando evento válido para agregar app a pantalla de inicio', event);
      this.deferredPromptSubject.next(event);
    } else {
      console.warn('[Service] Intento de guardar un evento no válido', event);
    }
  }
  
  getDeferredPrompt(): any {
    const prompt = this.deferredPromptSubject.getValue();
    
    // Validar que el prompt sea válido antes de devolverlo
    if (prompt && typeof prompt.prompt === 'function') {
      return prompt;
    }
    
    console.warn('[Service] No hay un prompt válido disponible');
    return null;
  }
  
  clearDeferredPrompt(): void {
    this.deferredPromptSubject.next(null);
  }
  
  showDialog(): void {
    if (!this.isPwaInstalled() && !this.hasUserDismissedSubject.value) {
      console.log('[Service] Mostrando diálogo de instalación');
      this.dialogShownSubject.next(true);
    } else {
      console.log('[Service] No se muestra el diálogo porque ya está instalada o fue descartado');
    }
  }
  
  hideDialog(): void {
    this.dialogShownSubject.next(false);
  }
  
  dismissDialog(permanently: boolean = false): void {
    this.hideDialog();
    
    if (permanently) {
      this.hasUserDismissedSubject.next(true);
      localStorage.setItem('pwa-install-dismissed', 'true');
    }
  }
  
  markAsInstalled(): void {
    console.log('[Service] Marcando PWA como instalada');
    localStorage.setItem('pwa-installed', 'true');
    this.installedPWA = true;
    this.hideDialog();
  }
} 