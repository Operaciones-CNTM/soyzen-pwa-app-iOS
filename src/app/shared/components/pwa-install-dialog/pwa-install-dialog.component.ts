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
          
          // Para pruebas: mostrar el diálogo inmediatamente si tenemos el prompt
          // if (prompt && this.isAndroid) {
          //   setTimeout(() => {
          //     this.pwaInstallService.showDialog();
          //   }, 1000);
          // }
        })
      );
      
      // Verificar si la PWA ya está instalada
      if (this.pwaInstallService.isPwaInstalled()) {
        return;
      }

      // Mostrar el diálogo después de 35 segundos
      setTimeout(() => {
        this.pwaInstallService.showDialog();
      }, 35000);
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
    console.log('Intentando instalar PWA en Android, deferredPrompt:', this.deferredPrompt);
    
    if (this.isAndroid && this.deferredPrompt) {
      try {
        // Mostrar el diálogo de instalación nativo
        this.deferredPrompt.prompt();
        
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
        
      } catch (error) {
        console.error('Error al intentar instalar la PWA:', error);
      }
      
      // Ocultar nuestro diálogo personalizado
      this.hidePrompt();
    } else if (this.isAndroid && !this.deferredPrompt) {
      console.log('No se puede instalar: deferredPrompt no disponible');
      
      // Mostrar instrucciones manuales para Android si no hay prompt disponible
      alert('Para instalar esta aplicación, por favor:\n\n1. Abra los tres puntos del menú de su navegador\n2. Seleccione "Instalar aplicación" o "Añadir a pantalla de inicio"');
      
      this.hidePrompt();
    } else {
      // Para otros dispositivos
      console.log('Dispositivo no Android o sin soporte de instalación');
      this.hidePrompt();
    }
  }
} 