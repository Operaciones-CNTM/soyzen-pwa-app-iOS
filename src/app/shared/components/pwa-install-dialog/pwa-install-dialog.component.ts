import { Component, OnInit, OnDestroy, ChangeDetectorRef, NgZone } from '@angular/core';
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
  private readonly DELAY_TIME = 5000; // 5 segundos para pruebas
  
  constructor(
    private pwaInstallService: PwaInstallService,
    private platform: Platform,
    private changeDetectorRef: ChangeDetectorRef,
    private ngZone: NgZone
  ) {
    this.isIos = this.platform.IOS;
    this.isAndroid = this.platform.ANDROID;
    
    // Capturar el evento beforeinstallprompt a nivel de componente para redundancia
    window.addEventListener('beforeinstallprompt', (e: any) => {
      e.preventDefault();
      
      if (e && typeof e.prompt === 'function' && typeof e.userChoice === 'object') {
        console.log('[Componente] Evento beforeinstallprompt válido capturado directamente por el componente', e);
        this.ngZone.run(() => {
          this.deferredPrompt = e;
          this.changeDetectorRef.detectChanges();
          
          if (this.isAndroid) {
            console.log('[Componente] Android detectado, preparando para mostrar diálogo...');
          }
        });
      } else {
        console.warn('[Componente] Evento capturado pero NO es válido:', e);
        console.warn('[Componente] ¿Tiene prompt?', e && typeof e.prompt);
        console.warn('[Componente] ¿Tiene userChoice?', e && typeof e.userChoice);
      }
    });
  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platform)) {
      this.detectPlatform();
      this.isMobile = this.pwaInstallService.isMobile();
      
      // Si no es un dispositivo móvil, no mostrar el diálogo
      if (!this.isMobile) {
        return;
      }
      
      // Verificar si la PWA ya está instalada
      if (this.pwaInstallService.isPwaInstalled()) {
        return;
      }
      
      // Suscribirse al evento deferredPrompt del servicio
      this.subscriptions.push(
        this.pwaInstallService.deferredPrompt$.subscribe(prompt => {
          console.log('[Componente] Recibido prompt del servicio:', prompt);
          
          if (prompt && typeof prompt.prompt === 'function') {
            console.log('[Componente] El prompt recibido tiene un método prompt() válido');
            this.deferredPrompt = prompt;
            
            if (this.isAndroid) {
              console.log('[Componente] Es Android, preparando para mostrar después del retraso...');
              setTimeout(() => {
                this.ngZone.run(() => {
                  console.log('[Componente] Mostrando diálogo después del tiempo de espera');
                  this.checkAndShowDialog();
                });
              }, this.DELAY_TIME);
            }
          } else if (prompt) {
            console.warn('[Componente] El prompt recibido NO tiene un método prompt() válido:', prompt);
            console.warn('[Componente] Tipo de prompt.prompt:', prompt && typeof prompt.prompt);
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
      
      // Comprobar si debemos mostrar el diálogo después del retraso
      setTimeout(() => {
        console.log('[Componente] Comprobando si se debe mostrar diálogo después del tiempo de espera');
        this.checkAndShowDialog();
      }, this.DELAY_TIME);
    }
  }
  
  detectPlatform(): void {
    // Detectar dispositivos iOS y Android
    const userAgent = navigator.userAgent || navigator.vendor;
    
    // Detectar iOS
    this.isIos = /iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream;
    
    // Detectar Android
    this.isAndroid = /Android/i.test(userAgent);
  }
  
  checkAndShowDialog(): void {
    console.log('[Componente] Verificando condiciones para mostrar diálogo');
    console.log('[Componente] deferredPrompt disponible:', !!this.deferredPrompt);
    console.log('[Componente] deferredPrompt.prompt es función:', this.deferredPrompt && typeof this.deferredPrompt.prompt === 'function');
    
    if (this.deferredPrompt && typeof this.deferredPrompt.prompt === 'function') {
      console.log('[Componente] Prompt válido, mostrando diálogo');
      this.pwaInstallService.showDialog();
    } else {
      console.log('[Componente] Intentando obtener el prompt directamente del servicio');
      const servicePrompt = this.pwaInstallService.getDeferredPrompt();
      
      if (servicePrompt && typeof servicePrompt.prompt === 'function') {
        console.log('[Componente] Prompt obtenido del servicio es válido, usando éste');
        this.deferredPrompt = servicePrompt;
        this.pwaInstallService.showDialog();
      } else {
        console.warn('[Componente] No se encontró un prompt válido ni en el componente ni en el servicio');
      }
    }
  }

  installPwa(): void {
    console.log('[Componente] Intentando instalar PWA, deferredPrompt:', this.deferredPrompt);
    
    // Verificar si tenemos un prompt válido
    if (!this.deferredPrompt) {
      console.warn('[Componente] No hay un deferredPrompt disponible');
      // Intentar obtener el prompt del servicio como último recurso
      this.deferredPrompt = this.pwaInstallService.getDeferredPrompt();
    }
    
    if (this.deferredPrompt && typeof this.deferredPrompt.prompt === 'function') {
      console.log('[Componente] Ejecutando prompt() para mostrar diálogo nativo');
      
      // Mostrar el diálogo nativo de instalación
      this.deferredPrompt.prompt()
        .then((choiceResult: any) => {
          if (choiceResult && choiceResult.outcome === 'accepted') {
            console.log('[Componente] Usuario aceptó instalar la PWA');
            this.pwaInstallService.markAsInstalled();
          } else {
            console.log('[Componente] Usuario rechazó instalar la PWA');
          }
          
          // Limpiar el objeto deferredPrompt después de usarlo
          this.deferredPrompt = null;
          this.pwaInstallService.clearDeferredPrompt();
          this.closeDialog();
        })
        .catch((error: any) => {
          console.error('[Componente] Error al intentar mostrar diálogo de instalación:', error);
          alert('No se pudo mostrar el diálogo de instalación. Por favor, intenta agregar la app manualmente desde el menú del navegador.');
          this.closeDialog();
        });
    } else {
      console.error('[Componente] Error: deferredPrompt no es válido o no tiene método prompt');
      
      if (this.deferredPrompt) {
        console.error('[Componente] Detalles del deferredPrompt no válido:', JSON.stringify({
          hasPrompt: !!this.deferredPrompt.prompt,
          typeOfPrompt: typeof this.deferredPrompt.prompt,
          hasUserChoice: !!this.deferredPrompt.userChoice,
          typeOfUserChoice: typeof this.deferredPrompt.userChoice
        }));
      }
      
      alert('No se puede instalar en este momento. Por favor, agrega la app manualmente desde el menú del navegador.');
      this.closeDialog();
    }
  }

  closeDialog(): void {
    this.pwaInstallService.hideDialog();
  }

  dismissDialog(): void {
    this.pwaInstallService.dismissDialog(true);
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }
} 