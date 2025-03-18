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
    let deferredPrompt: any = null;
    
    // Obtener el valor actual del prompt diferido
    this.pwaInstallService.deferredPrompt$.pipe(take(1)).subscribe(prompt => {
      deferredPrompt = prompt;
    });
    
    if (!this.isIOS && deferredPrompt) {
      // Mostrar el diálogo de instalación
      deferredPrompt.prompt();
      
      // Esperar la respuesta del usuario
      const { outcome } = await deferredPrompt.userChoice;
      
      // Si el usuario acepta la instalación
      if (outcome === 'accepted') {
        this.pwaInstallService.markAsInstalled();
      }
      
      // Limpiar el prompt guardado
      this.pwaInstallService.clearDeferredPrompt();
      
      // Ocultar nuestro diálogo
      this.hidePrompt();
    }
  }
} 