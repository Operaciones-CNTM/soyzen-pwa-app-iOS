import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

// Interfaces para definir tipos
interface WindowWithPWA extends Window {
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
  
  constructor() {
    console.log('[PWA-SERVICE] Servicio inicializado');
    
    // Intentar capturar el evento beforeinstallprompt a nivel de servicio
    window.addEventListener('beforeinstallprompt', (e: Event) => {
      console.log('[PWA-SERVICE] Evento beforeinstallprompt capturado:', e);
      
      // Prevenir comportamiento predeterminado
      e.preventDefault();
      
      // Guardar el evento para usarlo más tarde
      this.deferredPromptSubject.next(e);
      
      // Notificar a cualquier componente que esté escuchando que hay un prompt disponible
      window.dispatchEvent(new CustomEvent('pwa-prompt-available', { detail: e }));
    });
  }
  
  /**
   * Verifica si la PWA es instalable
   * @returns Promesa que resuelve a true si es instalable, false si no
   */
  public checkInstallable(): Promise<boolean> {
    return new Promise((resolve) => {
      // Verificar si ya está instalada
      if (this.isPwaInstalled()) {
        console.log('[PWA-SERVICE] La PWA ya está instalada');
        resolve(false);
        return;
      }
      
      // Verificar si existe un prompt disponible (función global o capturado por el servicio)
      const windowWithPWA = window as WindowWithPWA;
      if (windowWithPWA.deferredPrompt && typeof windowWithPWA.deferredPrompt.prompt === 'function') {
        console.log('[PWA-SERVICE] Usando prompt global - PWA es instalable');
        resolve(true);
        return;
      }
      
      // Si no hay prompt, verificar si estamos en un dispositivo compatible
      const userAgent = navigator.userAgent || navigator.vendor || (window as WindowWithPWA).opera;
      const isAndroid = /android/i.test(userAgent);
      const isIOS = /iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream;
      
      if (isIOS) {
        // iOS siempre permite instalar PWAs a través de Safari (aunque no tengamos prompt)
        console.log('[PWA-SERVICE] Dispositivo iOS detectado, permitiendo instalación manual');
        resolve(true);
        return;
      }
      
      if (isAndroid) {
        // En Android, podríamos tener un prompt más tarde
        console.log('[PWA-SERVICE] Dispositivo Android detectado, pero sin prompt disponible');
        resolve(true);
        return;
      }
      
      console.log('[PWA-SERVICE] No se detectó un entorno compatible para instalación');
      resolve(false);
    });
  }
  
  /**
   * Instala la PWA usando el PROMPT NATIVO DEL SISTEMA OPERATIVO
   * @returns Promesa que resuelve a true si se instaló, false si no
   */
  public installPwa(): Promise<boolean> {
    return new Promise((resolve, reject) => {
      console.log('[PWA-SERVICE] Iniciando instalación usando el prompt nativo...');
      
      // Si hay un prompt global, usarlo directamente
      const windowWithPWA = window as WindowWithPWA;
      if (windowWithPWA.deferredPrompt && typeof windowWithPWA.deferredPrompt.prompt === 'function') {
        console.log('[PWA-SERVICE] Usando prompt nativo del sistema para instalar');
        
        const promptEvent = windowWithPWA.deferredPrompt;
        
        // MOSTRAR EL PROMPT NATIVO DEL SISTEMA
        promptEvent.prompt();
        
        // Esperar por la elección del usuario
        promptEvent.userChoice
          .then((choiceResult: {outcome: string}) => {
            if (choiceResult.outcome === 'accepted') {
              console.log('[PWA-SERVICE] Usuario aceptó instalar la PWA');
              localStorage.setItem('pwa-installed', 'true');
              windowWithPWA.deferredPrompt = null; // Limpiar el prompt
              resolve(true);
            } else {
              console.log('[PWA-SERVICE] Usuario rechazó instalar la PWA');
              resolve(false);
            }
          })
          .catch((error: Error) => {
            console.error('[PWA-SERVICE] Error en la instalación:', error);
            reject(error);
          });
          
        return;
      }
      
      // Si no hay prompt disponible, mostrar instrucciones para instalación manual
      console.log('[PWA-SERVICE] No hay prompt nativo disponible, mostrando instrucciones manuales');
      
      const userAgent = navigator.userAgent || navigator.vendor || (window as WindowWithPWA).opera;
      const isAndroid = /android/i.test(userAgent);
      const isIOS = /iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream;
      
      if (isAndroid) {
        alert('Para instalar esta aplicación, toca los tres puntos (⋮) en la parte superior del navegador y selecciona "Instalar aplicación".');
      } else if (isIOS) {
        alert('Para instalar esta aplicación en iOS, toca el ícono de compartir y selecciona "Añadir a pantalla de inicio".');
      } else {
        alert('Para instalar esta aplicación, usa la opción "Instalar" o "Añadir a pantalla de inicio" en el menú de tu navegador.');
      }
      
      resolve(false);
    });
  }
  
  /**
   * Verifica si la PWA ya está instalada
   * @returns true si está instalada, false si no
   */
  private isPwaInstalled(): boolean {
    // Verificar si se está ejecutando en modo standalone
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || 
                        window.matchMedia('(display-mode: fullscreen)').matches || 
                        (window.navigator as any).standalone === true;
                        
    // Verificar si fue marcada como instalada previamente
    const isMarkedAsInstalled = localStorage.getItem('pwa-installed') === 'true';
    
    return isStandalone || isMarkedAsInstalled;
  }
} 