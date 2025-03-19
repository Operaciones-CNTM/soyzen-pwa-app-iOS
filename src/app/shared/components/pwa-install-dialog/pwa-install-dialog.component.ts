import { Component, OnInit, HostListener, Inject, PLATFORM_ID } from '@angular/core';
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
    private pwaInstallService: PwaInstallService
  ) {}
  
  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.detectPlatform();
      this.isMobile = this.pwaInstallService.isMobile();
      
      // Si no es un dispositivo móvil, no mostrar el diálogo
      if (!this.isMobile) {
        return;
      }
      
      // Suscribirse al estado del diálogo
      this.subscription.add(
        this.pwaInstallService.dialogShown$.subscribe(shown => {
          this.showInstallPrompt = shown;
        })
      );
      
      // Suscribirse al prompt diferido
      this.subscription.add(
        this.pwaInstallService.deferredPrompt$.subscribe(prompt => {
          this.deferredPrompt = prompt;
        })
      );
      
      // Verificar si la PWA ya está instalada
      if (this.pwaInstallService.isPwaInstalled()) {
        return;
      }

      // Mostrar el diálogo después de 35 segundos o inmediatamente para desarrollo
      setTimeout(() => {
        this.pwaInstallService.showDialog();
      }, 35000);

      // Solo para pruebas - remover en producción
      // setTimeout(() => {
      //   this.pwaInstallService.showDialog();
      // }, 3000);
    }
  }
  
  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  @HostListener('window:beforeinstallprompt', ['$event'])
  onBeforeInstallPrompt(e: any) {
    // Prevenir que el navegador muestre automáticamente el diálogo de instalación
    e.preventDefault();
    console.log('Evento beforeinstallprompt capturado', e);
    // Guardar el evento en el servicio
    this.pwaInstallService.setDeferredPrompt(e);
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
    console.log('Intentando agregar SoyZen a la pantalla de inicio, deferredPrompt:', this.deferredPrompt);
    
    if (!this.isIOS && this.deferredPrompt) {
      try {
        // Mostrar el diálogo de instalación
        this.deferredPrompt.prompt();
        
        // Esperar la respuesta del usuario
        const choiceResult = await this.deferredPrompt.userChoice;
        console.log('Resultado de userChoice:', choiceResult);
        
        // Si el usuario acepta la instalación
        if (choiceResult.outcome === 'accepted') {
          console.log('El usuario aceptó agregar la app a la pantalla de inicio');
          this.pwaInstallService.markAsInstalled();
        } else {
          console.log('El usuario rechazó agregar la app a la pantalla de inicio');
        }
        
        // Limpiar el prompt guardado
        this.pwaInstallService.clearDeferredPrompt();
        this.deferredPrompt = null;
        
      } catch (error) {
        console.error('Error al intentar agregar la app a la pantalla de inicio:', error);
      }
      
      // Ocultar nuestro diálogo
      this.hidePrompt();
    } else {
      console.log('No se puede agregar a la pantalla de inicio: isIOS =', this.isIOS, 'deferredPrompt =', !!this.deferredPrompt);
      
      // Si no hay prompt disponible pero estamos en Android, podemos intentar mostrar alternativas
      if (this.isAndroid && !this.deferredPrompt) {
        alert('Por favor, use la opción "Añadir a pantalla de inicio" en el menú de su navegador.');
      }
      
      this.hidePrompt();
    }
  }
} 