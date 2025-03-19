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
  private readonly DELAY_TIME = 5000; // 5 segundos para pruebas
  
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
    
    // Forzar Android para pruebas
    this.isAndroid = true;
    this.isIos = false;
    
    // Exponer el componente para pruebas desde la consola
    this.exposeForDebugging();
    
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
            // Crear una copia funcional del evento para evitar problemas de referencia
            this.deferredPrompt = {
              prompt: e.prompt.bind(e),
              userChoice: e.userChoice,
              platforms: e.platforms || [],
              type: e.type,
              isTrusted: e.isTrusted
            };
            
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
      this.isMobile = true; // Forzamos mobile para pruebas
      
      // FORZAMOS EL DIÁLOGO PARA PRUEBAS - Mostrarlo después de 3 segundos
      setTimeout(() => {
        console.log('[PWA Debug] Forzando mostrar diálogo después de timeout');
        this.showDialog = true;
        this.changeDetectorRef.detectChanges();
      }, 3000);
      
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
      
      // Comprobar si debemos mostrar el diálogo después del retraso
      setTimeout(() => {
        console.log('[Componente] Comprobando si se debe mostrar diálogo después del tiempo de espera');
        this.checkAndShowDialog();
      }, this.DELAY_TIME);
    }
  }
  
  // Método para exponer el componente para pruebas desde la consola
  private exposeForDebugging(): void {
    if (isPlatformBrowser(this.platform)) {
      // Exponer métodos para depuración
      (window as any).pwaDebug = {
        // Mostrar el diálogo manualmente
        showDialog: () => {
          this.ngZone.run(() => {
            console.log('[DEBUG] Mostrando diálogo manualmente');
            this.showDialog = true;
            this.changeDetectorRef.detectChanges();
          });
        },
        
        // Ocultar el diálogo manualmente
        hideDialog: () => {
          this.ngZone.run(() => {
            console.log('[DEBUG] Ocultando diálogo manualmente');
            this.showDialog = false;
            this.changeDetectorRef.detectChanges();
          });
        },
        
        // Forzar mostrar directamente sin usar el servicio
        forceShowDirectly: () => {
          this.ngZone.run(() => {
            console.log('[DEBUG] Forzando mostrar diálogo directamente');
            this.showDialog = true;
            this.isAndroid = true;
            this.changeDetectorRef.detectChanges();
            console.log('[DEBUG] Estado showDialog:', this.showDialog);
          });
        },
        
        // Verificar diálogo en DOM
        checkDialogVisibility: () => {
          const dialogElement = document.querySelector('.pwa-install-dialog');
          const computedStyle = dialogElement ? window.getComputedStyle(dialogElement) : null;
          console.log('[DEBUG] Elemento de diálogo encontrado:', !!dialogElement);
          
          if (dialogElement && computedStyle) {
            console.log('[DEBUG] Estilo del diálogo:', {
              display: computedStyle.display,
              visibility: computedStyle.visibility,
              opacity: computedStyle.opacity,
              zIndex: computedStyle.zIndex,
              position: computedStyle.position
            });
          }
          
          return {
            element: !!dialogElement,
            showDialogState: this.showDialog,
            visibleInDOM: dialogElement && 
                          computedStyle && 
                          computedStyle.display !== 'none' && 
                          computedStyle.visibility !== 'hidden'
          };
        },
        
        // Simular evento beforeinstallprompt
        simulateEvent: () => {
          this.ngZone.run(() => {
            console.log('[DEBUG] Simulando evento beforeinstallprompt');
            
            if ((window as any).pwaTestHelper) {
              const simulatedEvent = (window as any).pwaTestHelper.simulateBeforeInstallPromptEvent();
              console.log('[DEBUG] Evento simulado:', simulatedEvent);
            } else {
              console.warn('[DEBUG] Script pwaTestHelper no encontrado');
            }
          });
        },
        
        // Método para forzar la visualización del diálogo ignorando todas las condiciones
        forceShowDialog: () => {
          this.ngZone.run(() => {
            console.log('[DEBUG] Forzando mostrar diálogo sin validaciones');
            
            // Detectar plataforma para mostrar el diálogo correcto
            this.detectPlatform();
            
            // Forzar la visualización del diálogo
            this.showDialog = true;
            this.changeDetectorRef.detectChanges();
            
            console.log('[DEBUG] Diálogo forzado visible:', this.showDialog);
            console.log('[DEBUG] Plataforma:', {
              isAndroid: this.isAndroid,
              isIos: this.isIos,
              isMobile: this.isMobile
            });
          });
        },
        
        // Verificar estado
        checkStatus: () => {
          console.log('[DEBUG] Estado del diálogo:', {
            showDialog: this.showDialog,
            isIos: this.isIos,
            isAndroid: this.isAndroid,
            isMobile: this.isMobile,
            hasDeferredPrompt: !!this.deferredPrompt,
            promptIsValid: this.isValidPrompt(this.deferredPrompt)
          });
          
          if ((window as any).pwaTestHelper) {
            (window as any).pwaTestHelper.checkPwaStatus();
          }
        },
        
        // Resetear estado
        resetState: () => {
          this.ngZone.run(() => {
            console.log('[DEBUG] Reseteando estado de PWA');
            
            if ((window as any).pwaTestHelper) {
              (window as any).pwaTestHelper.resetPwaState();
            } else {
              localStorage.removeItem('pwa-installed');
              localStorage.removeItem('pwa-install-dismissed');
            }
            
            this.pwaInstallService.hideDialog();
            window.location.reload();
          });
        },
        
        // Crear un prompt simulado y mostrarlo
        createMockPromptAndShow: () => {
          this.ngZone.run(() => {
            console.log('[DEBUG] Creando un prompt simulado y mostrando diálogo');
            
            // Crear un prompt simulado
            this.deferredPrompt = {
              prompt: function() {
                console.log('[DEBUG] Método prompt() simulado ejecutado');
                return Promise.resolve();
              },
              userChoice: Promise.resolve({ outcome: 'accepted' }),
              platforms: ['web'],
              isTrusted: true
            };
            
            console.log('[DEBUG] Prompt simulado creado:', this.deferredPrompt);
            
            // Mostrar el diálogo
            this.showDialog = true;
            this.changeDetectorRef.detectChanges();
          });
        }
      };
      
      console.log('[Componente] Métodos de depuración disponibles en window.pwaDebug');
    }
  }
  
  detectPlatform(): void {
    // Detectar dispositivos iOS y Android
    const userAgent = navigator.userAgent || navigator.vendor;
    
    // Detectar iOS
    this.isIos = /iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream;
    
    // Detectar Android
    this.isAndroid = /Android/i.test(userAgent);
    
    // Forzar Android para pruebas
    this.isAndroid = true;
    
    console.log('[PWA Debug] Plataforma detectada:', {
      isAndroid: this.isAndroid,
      isIos: this.isIos,
      userAgent: userAgent
    });
  }
  
  checkAndShowDialog(): void {
    console.log('[Componente] Verificando condiciones para mostrar diálogo');
    
    // Forzar mostrar diálogo para pruebas
    console.log('[Componente] Forzando mostrar diálogo directamente');
    this.showDialog = true;
    this.changeDetectorRef.detectChanges();
    
    const isValidPrompt = this.isValidPrompt(this.deferredPrompt);
    console.log('[Componente] ¿Es un prompt válido?', isValidPrompt);
    
    if (isValidPrompt) {
      console.log('[Componente] Prompt válido');
    } else {
      console.log('[Componente] Prompt no válido pero igual mostramos diálogo');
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

  installPwa(): void {
    console.log('[Componente] Intentando instalar PWA, deferredPrompt:', this.deferredPrompt);
    
    // Verificar si tenemos un prompt válido
    if (!this.isValidPrompt(this.deferredPrompt)) {
      console.warn('[Componente] No hay un deferredPrompt válido disponible');
      
      // Intentar obtener el prompt del servicio como último recurso
      this.deferredPrompt = this.pwaInstallService.getDeferredPrompt();
      
      // Si seguimos sin un prompt válido, informar al usuario
      if (!this.isValidPrompt(this.deferredPrompt)) {
        console.error('[Componente] No se encontró un prompt válido para instalar');
        alert('No se puede instalar automáticamente en este momento. Por favor, usa el menú del navegador para agregar a la pantalla de inicio.');
        this.closeDialog();
        return;
      }
    }
    
    console.log('[Componente] Ejecutando método prompt() para mostrar diálogo nativo');
    
    try {
      // Asegurarse de que prompt es una función antes de llamarla
      if (typeof this.deferredPrompt.prompt === 'function') {
        // Mostrar el diálogo nativo de instalación
        this.deferredPrompt.prompt()
          .then(() => {
            console.log('[Componente] Diálogo de instalación mostrado correctamente');
            
            // Esperar por la decisión del usuario
            return this.deferredPrompt.userChoice;
          })
          .then((choiceResult: any) => {
            console.log('[Componente] Resultado de userChoice:', choiceResult);
            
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
            console.error('[Componente] Error durante el proceso de instalación:', error);
            alert('Hubo un problema al mostrar el diálogo de instalación. Por favor, intenta agregar la app manualmente desde el menú del navegador.');
            this.closeDialog();
          });
      } else {
        throw new Error('El método prompt no es una función');
      }
    } catch (error) {
      console.error('[Componente] Error al intentar ejecutar prompt():', error);
      
      if (this.deferredPrompt) {
        console.error('[Componente] Detalles del objeto deferredPrompt:', JSON.stringify({
          hasPrompt: !!this.deferredPrompt.prompt,
          typeOfPrompt: typeof this.deferredPrompt.prompt,
          hasUserChoice: !!this.deferredPrompt.userChoice,
          typeOfUserChoice: typeof this.deferredPrompt.userChoice,
          isTrusted: this.deferredPrompt.isTrusted
        }));
      }
      
      alert('No se puede instalar en este momento. Por favor, agrega la app manualmente desde el menú del navegador.');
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