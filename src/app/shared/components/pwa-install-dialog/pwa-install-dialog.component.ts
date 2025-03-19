import { Component, OnInit, HostListener, Inject, PLATFORM_ID, NgZone } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { PwaInstallService } from '@shared/services/pwa-install.service';
import { Subscription, take } from 'rxjs';

@Component({
  selector: 'app-pwa-install-dialog',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule],
  templateUrl: './pwa-install-dialog.component.html',
  styleUrls: ['./pwa-install-dialog.component.scss']
})
export class PwaInstallDialogComponent implements OnInit {
  
  showInstallPrompt = false;
  isIOS = false;
  isAndroid = false;
  isMobile = false;
  private deferredPrompt: any = null;
  private subscription = new Subscription();
  
  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private pwaInstallService: PwaInstallService,
    private ngZone: NgZone
  ) {}
  
  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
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
      
      // Suscribirse al estado del diálogo
      this.subscription.add(
        this.pwaInstallService.dialogShown$.subscribe(shown => {
          this.ngZone.run(() => {
            this.showInstallPrompt = shown;
          });
        })
      );
      
      // Suscribirse al prompt diferido
      this.subscription.add(
        this.pwaInstallService.deferredPrompt$.subscribe(prompt => {
          console.log('Prompt recibido en componente:', prompt);
          this.deferredPrompt = prompt;
          
          // Si recibimos el prompt y estamos en Android, mostrar el diálogo inmediatamente
          if (prompt && this.isAndroid) {
            console.log('Mostrando diálogo automáticamente al recibir el prompt');
            setTimeout(() => {
              this.pwaInstallService.showDialog();
            }, 1000);
          }
        })
      );
      
      // Registrar el evento beforeinstallprompt a nivel de componente también
      window.addEventListener('beforeinstallprompt', this.handleBeforeInstallPrompt.bind(this));

      // Para producción: mostrar después de 35 segundos
      // Para pruebas: mostrar después de 5 segundos para facilitar el testeo
      const DELAY_TIME = 5000; // 5 segundos para pruebas, cambiar a 35000 para producción
      
      console.log(`Programando mostrar el diálogo en ${DELAY_TIME/1000} segundos`);
      setTimeout(() => {
        if (this.deferredPrompt) {
          console.log('Ya tenemos el prompt, mostrando diálogo...');
          this.pwaInstallService.showDialog();
        } else {
          console.log('No tenemos prompt aún, intentando forzar el evento...');
          // Intentar forzar el evento beforeinstallprompt
          try {
            const event = new Event('beforeinstallprompt', { cancelable: true });
            window.dispatchEvent(event);
            
            // Intentar mostrar el diálogo de todos modos
            setTimeout(() => {
              this.pwaInstallService.showDialog();
            }, 1000);
          } catch (e) {
            console.error('Error al intentar forzar el evento:', e);
            this.pwaInstallService.showDialog();
          }
        }
      }, DELAY_TIME);
    }
  }
  
  ngOnDestroy(): void {
    this.subscription.unsubscribe();
    // Remover el listener para evitar memory leaks
    window.removeEventListener('beforeinstallprompt', this.handleBeforeInstallPrompt.bind(this));
  }

  handleBeforeInstallPrompt(e: any) {
    // Prevenir que el navegador muestre automáticamente el diálogo
    e.preventDefault();
    console.log('Evento beforeinstallprompt capturado en componente', e);
    // Guardar el evento directamente en el componente y en el servicio
    this.ngZone.run(() => {
      this.deferredPrompt = e;
      this.pwaInstallService.setDeferredPrompt(e);
    });
  }

  @HostListener('window:beforeinstallprompt', ['$event'])
  onBeforeInstallPrompt(e: any) {
    // Este es un método secundario por si el otro listener no captura el evento
    e.preventDefault();
    console.log('Evento beforeinstallprompt capturado por HostListener', e);
    this.ngZone.run(() => {
      this.deferredPrompt = e;
      this.pwaInstallService.setDeferredPrompt(e);
    });
  }

  detectPlatform() {
    const userAgent = navigator.userAgent || navigator.vendor;
    
    // Detectar iOS
    this.isIOS = /iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream;
    
    // Detectar Android
    this.isAndroid = /android/i.test(userAgent);
  }

  hidePrompt() {
    this.pwaInstallService.dismissDialog();
  }

  dismissPermanently() {
    this.pwaInstallService.dismissDialog(true);
  }

  async installPwa() {
    console.log('Intentando instalar PWA en Android, deferredPrompt:', this.deferredPrompt);
    
    // Ocultar nuestro diálogo personalizado inmediatamente
    this.hidePrompt();
    
    try {
      // Verificar si tenemos el prompt disponible
      if (this.isAndroid && this.deferredPrompt) {
        console.log('Ejecutando prompt() para instalar...');
        
        // Mostrar el diálogo de instalación nativo directamente
        await this.deferredPrompt.prompt();
        
        // Esperar la respuesta del usuario
        const choiceResult = await this.deferredPrompt.userChoice;
        console.log('Resultado de userChoice:', choiceResult);
        
        // Si el usuario acepta la instalación
        if (choiceResult.outcome === 'accepted') {
          console.log('El usuario aceptó instalar la PWA');
          this.pwaInstallService.markAsInstalled();
        } else {
          console.log('El usuario rechazó instalar la PWA');
        }
        
        // Limpiar el prompt guardado
        this.pwaInstallService.clearDeferredPrompt();
        this.deferredPrompt = null;
      } else if (this.isAndroid) {
        console.log('No hay deferredPrompt disponible, intentando alternativas...');
        
        // Intentar lanzar el evento beforeinstallprompt manualmente
        const event = new Event('beforeinstallprompt', { cancelable: true });
        window.dispatchEvent(event);
        
        // Si eso falla, intentar con el servicio
        const servicePrompt = this.pwaInstallService.getDeferredPrompt();
        if (servicePrompt) {
          console.log('Utilizando prompt del servicio');
          await servicePrompt.prompt();
          const result = await servicePrompt.userChoice;
          console.log('Resultado usando prompt del servicio:', result);
        } else {
          console.log('No hay métodos disponibles para instalar la PWA');
        }
      } else {
        console.log('Dispositivo no Android');
      }
    } catch (error) {
      console.error('Error al intentar instalar la PWA:', error);
    }
  }
} 