import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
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
  
  constructor(@Inject(PLATFORM_ID) private platformId: Object) {
    if (isPlatformBrowser(this.platformId)) {
      // Detectar si es un dispositivo móvil
      this.detectMobileDevice();
      
      // Comprobar si el usuario ya ha descartado el diálogo
      const hasUserDismissed = localStorage.getItem('pwa-install-dismissed');
      if (hasUserDismissed === 'true') {
        this.hasUserDismissedSubject.next(true);
      }

      // Comprobar si la PWA ya está instalada
      if (this.isPwaInstalled()) {
        localStorage.setItem('pwa-installed', 'true');
      }

      // Escuchar el evento beforeinstallprompt a nivel global
      window.addEventListener('beforeinstallprompt', (e: any) => {
        // Prevenir el comportamiento por defecto
        e.preventDefault();
        console.log('Evento beforeinstallprompt capturado en el servicio');
        // Guardar el evento
        this.setDeferredPrompt(e);
      });

      // También comprobar si está en modo standalone o si fue instalada anteriormente
      window.addEventListener('appinstalled', () => {
        console.log('App agregada a la pantalla de inicio');
        this.markAsInstalled();
      });
    }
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
    console.log('Guardando evento para agregar app a pantalla de inicio', event);
    this.deferredPromptSubject.next(event);
  }
  
  clearDeferredPrompt(): void {
    this.deferredPromptSubject.next(null);
  }
  
  showDialog(): void {
    if (!this.isPwaInstalled() && !this.hasUserDismissedSubject.value) {
      this.dialogShownSubject.next(true);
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
    localStorage.setItem('pwa-installed', 'true');
    this.hideDialog();
  }
} 