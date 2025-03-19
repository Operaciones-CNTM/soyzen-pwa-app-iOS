import { Injectable } from '@angular/core';
import { Subject, Observable, BehaviorSubject } from 'rxjs';
import { Platform } from '@angular/cdk/platform';

// Interfaces para definir tipos
interface WindowWithPWA extends Omit<Window, 'deferredPrompt'> {
  deferredPrompt?: any;
  installPwa?: () => void;
  opera?: any;
}

@Injectable({
  providedIn: 'root'
})
export class PwaService {
  private deferredPromptSubject = new Subject<any>();
  public deferredPrompt$ = this.deferredPromptSubject.asObservable();
  
  // BehaviorSubject para controlar la visibilidad del diálogo de instalación
  private showInstallPromptSubject = new BehaviorSubject<boolean>(false);
  public showInstallPrompt$ = this.showInstallPromptSubject.asObservable();
  
  // Propiedades para detectar plataformas
  public isIos: boolean = false;
  public isAndroid: boolean = false;
  public isDesktop: boolean = false;
  public standaloneMode: boolean = false;
  
  constructor(private platform: Platform) {
    console.log('[PWA-SERVICE] Servicio inicializado');
    
    // Detectar plataformas
    this.detectPlatform();
    
    // Comprobar si ya está en modo standalone
    this.standaloneMode = this.isInStandaloneMode();
    console.log('[PWA-SERVICE] ¿Modo standalone?', this.standaloneMode);
    
    // Si no está en modo standalone, configurar escucha del evento beforeinstallprompt
    if (!this.standaloneMode) {
      this.listenForInstallPrompt();
    }
  }
  
  /**
   * Detectar la plataforma del usuario
   */
  private detectPlatform(): void {
    this.isIos = this.platform.IOS;
    this.isAndroid = this.platform.ANDROID;
    this.isDesktop = this.platform.BLINK || 
                     this.platform.EDGE || 
                     this.platform.FIREFOX || 
                     this.platform.SAFARI ||
                     this.platform.TRIDENT;
                     
    console.log('[PWA-SERVICE] Plataforma detectada:', {
      ios: this.isIos,
      android: this.isAndroid,
      desktop: this.isDesktop
    });
  }
  
  /**
   * Comprobar si la app está en modo standalone (instalada)
   */
  private isInStandaloneMode(): boolean {
    // iOS
    const standaloneiOS = (window.navigator as any).standalone === true;
    
    // Android/otros
    const standaloneAndroid = window.matchMedia('(display-mode: standalone)').matches ||
                             window.matchMedia('(display-mode: fullscreen)').matches ||
                             window.matchMedia('(display-mode: minimal-ui)').matches;
                             
    const markedAsInstalled = localStorage.getItem('pwa-installed') === 'true';
    
    return standaloneiOS || standaloneAndroid || markedAsInstalled;
  }
  
  /**
   * Configurar escucha para el evento beforeinstallprompt
   */
  private listenForInstallPrompt(): void {
    window.addEventListener('beforeinstallprompt', (e: Event) => {
      console.log('[PWA-SERVICE] Evento beforeinstallprompt capturado:', e);
      
      // Prevenir comportamiento predeterminado
      e.preventDefault();
      
      // Guardar el evento para usarlo más tarde
      const prompt = e as any;
      this.deferredPromptSubject.next(prompt);
      
      // Guardar en window para acceso global
      (window as WindowWithPWA).deferredPrompt = prompt;
      
      // Emitir señal para mostrar diálogo de instalación
      this.showInstallPromptSubject.next(true);
      
      // Notificar a cualquier componente que esté escuchando que hay un prompt disponible
      window.dispatchEvent(new CustomEvent('pwa-prompt-available', { detail: e }));
    });
    
    // También escuchar el evento personalizado que puede dispararse desde otros lugares
    window.addEventListener('pwa-can-install', ((e: Event) => {
      const customEvent = e as CustomEvent;
      console.log('[PWA-SERVICE] Evento pwa-can-install recibido', customEvent.detail);
      
      this.showInstallPromptSubject.next(true);
    }) as EventListener);
    
    // Escuchar el evento de instalación completada
    window.addEventListener('appinstalled', (e) => {
      console.log('[PWA-SERVICE] La aplicación fue instalada');
      localStorage.setItem('pwa-installed', 'true');
      this.showInstallPromptSubject.next(false);
    });
  }
  
  /**
   * Obtener el evento de instalación más reciente
   */
  public getPromptEvent(): Promise<any> {
    return new Promise((resolve) => {
      const windowWithPWA = window as WindowWithPWA;
      
      // Si ya hay un prompt disponible, devolverlo inmediatamente
      if (windowWithPWA.deferredPrompt) {
        resolve(windowWithPWA.deferredPrompt);
        return;
      }
      
      // Si no hay prompt aún, suscribirse al observable
      const subscription = this.deferredPrompt$.subscribe(promptEvent => {
        if (promptEvent) {
          resolve(promptEvent);
          subscription.unsubscribe();
        }
      });
      
      // Establecer un timeout por si no llega el evento
      setTimeout(() => {
        subscription.unsubscribe();
        resolve(null);
      }, 3000);
    });
  }
  
  /**
   * Verificar si la PWA es instalable
   * @returns Promesa que resuelve a true si es instalable, false si no
   */
  public canPromptForInstallation(): Observable<boolean> {
    // Crear un BehaviorSubject para emitir el resultado
    const resultSubject = new BehaviorSubject<boolean>(false);
    
    // Si ya está en modo standalone, no es instalable
    if (this.standaloneMode) {
      console.log('[PWA-SERVICE] Ya está en modo standalone, no es instalable');
      resultSubject.next(false);
      return resultSubject.asObservable();
    }
    
    // Verificar si existe un prompt disponible (función global o capturado por el servicio)
    const windowWithPWA = window as WindowWithPWA;
    if (windowWithPWA.deferredPrompt && typeof windowWithPWA.deferredPrompt.prompt === 'function') {
      console.log('[PWA-SERVICE] Usando prompt global - PWA es instalable');
      resultSubject.next(true);
      return resultSubject.asObservable();
    }
    
    // En iOS o Android, la PWA siempre es instalable aunque no haya prompt programático
    if (this.isIos || this.isAndroid) {
      console.log('[PWA-SERVICE] Dispositivo móvil detectado, permitiendo instalación manual');
      resultSubject.next(true);
      return resultSubject.asObservable();
    }
    
    // Mantener la suscripción abierta brevemente por si llega el evento
    const subscription = this.deferredPrompt$.subscribe(promptEvent => {
      if (promptEvent) {
        resultSubject.next(true);
      }
    });
    
    // Establecer un timeout por si no llega el evento
    setTimeout(() => {
      subscription.unsubscribe();
    }, 3000);
    
    return resultSubject.asObservable();
  }
  
  /**
   * Mostrar el diálogo de instalación de PWA
   */
  public showInstallPrompt(): void {
    console.log('[PWA-SERVICE] Mostrando diálogo de instalación');
    this.showInstallPromptSubject.next(true);
    window.dispatchEvent(new Event('show-pwa-dialog'));
  }
  
  /**
   * Instala la PWA usando el PROMPT NATIVO DEL SISTEMA OPERATIVO
   * @returns Promesa que resuelve a true si se instaló, false si no
   */
  public installPwa(): Promise<boolean> {
    return new Promise(async (resolve, reject) => {
      console.log('[PWA-SERVICE] Iniciando instalación de PWA');
      
      // Si no está en modo standalone y es iOS, mostrar instrucciones
      if (!this.standaloneMode && this.isIos) {
        console.log('[PWA-SERVICE] Dispositivo iOS detectado, mostrando instrucciones manuales');
        // El diálogo con instrucciones se mostrará desde el componente
        resolve(false);
        return;
      }
      
      // Si hay un prompt global, usarlo directamente
      const windowWithPWA = window as WindowWithPWA;
      let promptEvent = windowWithPWA.deferredPrompt;
      
      // Si no hay prompt en la ventana, intentar obtenerlo del servicio
      if (!promptEvent) {
        console.log('[PWA-SERVICE] No se encontró prompt en window, intentando obtenerlo del servicio');
        promptEvent = await this.getPromptEvent();
      }
      
      if (promptEvent && typeof promptEvent.prompt === 'function') {
        console.log('[PWA-SERVICE] Usando prompt nativo del sistema para instalar:', promptEvent);
        
        try {
          // MOSTRAR EL PROMPT NATIVO DEL SISTEMA
          promptEvent.prompt();
          
          // Esperar por la elección del usuario
          const choiceResult = await promptEvent.userChoice;
          
          if (choiceResult.outcome === 'accepted') {
            console.log('[PWA-SERVICE] Usuario aceptó instalar la PWA');
            localStorage.setItem('pwa-installed', 'true');
            // Limpiar el prompt después de usarlo
            windowWithPWA.deferredPrompt = null;
            this.deferredPromptSubject.next(null);
            resolve(true);
          } else {
            console.log('[PWA-SERVICE] Usuario rechazó instalar la PWA');
            resolve(false);
          }
        } catch (error) {
          console.error('[PWA-SERVICE] Error en la instalación:', error);
          // Si hay un error, intentar mostrar instrucciones manuales
          if (this.isAndroid) {
            console.log('[PWA-SERVICE] Error al usar prompt, mostrando instrucciones manuales para Android');
          }
          reject(error);
        }
        
        return;
      }
      
      // Si no hay prompt disponible, pero es Android, mostrar instrucciones manuales
      if (this.isAndroid) {
        console.log('[PWA-SERVICE] No hay prompt disponible en Android, mostrando instrucciones manuales');
        // Asegurarse que se muestre el diálogo con instrucciones manuales
        this.showInstallPromptSubject.next(true);
        window.dispatchEvent(new Event('show-pwa-dialog'));
        resolve(false);
        return;
      }
      
      // Si llegamos aquí, no pudimos instalar
      console.log('[PWA-SERVICE] No se pudo instalar la PWA, plataforma no soportada');
      resolve(false);
    });
  }
} 