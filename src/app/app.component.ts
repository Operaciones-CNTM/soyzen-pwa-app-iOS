import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { MatIconRegistry } from "@angular/material/icon";
import { DomSanitizer } from '@angular/platform-browser';
import { UserServiceService } from '@shared/services/userService.service';
import { environment } from '../environments/environment';
import { BehaviorSubject, filter } from 'rxjs';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  schemas:[CUSTOM_ELEMENTS_SCHEMA]
})
export class AppComponent {
  title = 'soyZen';
  private tryAndBuySubject = new BehaviorSubject<any>(null); // Guarda la respuesta
  public tryAndBuy$ = this.tryAndBuySubject.asObservable();  // Observable al que se pueden suscribir
  private isLoading = false;
  public servicioAuth = inject(UserServiceService);
  
  // Variables para el manejo de la instalación de PWA
  deferredPrompt: any;
  showInstallButton = false;
  
  constructor(private matIconRegistry: MatIconRegistry,private sanitizer: DomSanitizer,private router: Router) {
    // Registrar todos los íconos SVG
    this.registerIcons();
    
    // Configurar el servicio de Auth
    const role = localStorage.getItem('role');
    if(!role){
      localStorage.setItem('role', 'guest');
    }
    
    // Capturar el evento de instalación de PWA
    window.addEventListener('beforeinstallprompt', (event) => {
      console.log('[PWA] Evento beforeinstallprompt capturado');
      // Prevenir que Chrome muestre su propio prompt
      event.preventDefault();
      // Guardar el evento para usarlo después
      this.deferredPrompt = event;
      // Mostrar nuestro botón de instalación
      this.showInstallButton = true;
    });
    
    // Comprobar si la app ya está instalada
    window.addEventListener('appinstalled', () => {
      console.log('[PWA] Aplicación instalada');
      // Ocultar el botón y limpiar el prompt
      this.showInstallButton = false;
      this.deferredPrompt = null;
    });
  }
  
  // Método para instalar la PWA directamente con el prompt nativo
  installPwa() {
    if (!this.deferredPrompt) {
      console.log('[PWA] No hay prompt disponible');
      return;
    }
    
    console.log('[PWA] Mostrando prompt nativo');
    // Mostrar el prompt nativo
    this.deferredPrompt.prompt();
    
    // Esperar la respuesta del usuario
    this.deferredPrompt.userChoice.then((choiceResult: any) => {
      if (choiceResult.outcome === 'accepted') {
        console.log('[PWA] Usuario aceptó la instalación');
      } else {
        console.log('[PWA] Usuario rechazó la instalación');
      }
      // Limpiar el prompt - solo se puede usar una vez
      this.deferredPrompt = null;
      this.showInstallButton = false;
    });
  }
  
  private registerIcons() {
    const safeIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/cancel.svg');
    const lockIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/lock.svg');
    const facebookIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/facebook_white.svg');
    const instagramIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/instagram_white.svg');
    const tiktokIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/tiktok_white.svg');
    const smileVideoIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/smile_video.svg');
    const switchVideoIconUrl = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/switch_video.svg');
    const bellNotification = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/bell_notification.svg');
    const bellEmpty = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/bell_empty.svg');
    const settings = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/settings.svg');
    const email = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/mail.svg');
    const eye = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/eye-empty.svg');
    const eyeoff = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/eye-off.svg');
    const user = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/user.svg');
    const smartphone = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/smartphone-device.svg');
    const checkCircle = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/check-circled-outline.svg');
    const cancelCircle = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/cancel-circle.svg');
    const deleteCircle = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/delete-circled-outline.svg');
    const shareAndroid = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/share-android.svg');
    const expand = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/expand.svg');
    const cancel = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/cancel.svg');
    const cancelClose = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/cancelClose.svg');
    const link = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/link.svg');
    const cancelClosito = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/cancelClosito.svg');
    const icoLinkWhite = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/icoLinkWhite.svg');
    const shareAndroidBlack = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/share-androidBlack.svg');
    const cancelBaja = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/cancelBaja.svg');
    this.matIconRegistry.addSvgIcon('my-cancel', safeIconUrl);
    this.matIconRegistry.addSvgIcon('my-lock', lockIconUrl);
    this.matIconRegistry.addSvgIcon('my-facebook-white', facebookIconUrl);
    this.matIconRegistry.addSvgIcon('my-instagram-white', instagramIconUrl);
    this.matIconRegistry.addSvgIcon('my-tiktok-white', tiktokIconUrl);
    this.matIconRegistry.addSvgIcon('my-smile-video', smileVideoIconUrl);
    this.matIconRegistry.addSvgIcon('my-switch-video', switchVideoIconUrl);
    this.matIconRegistry.addSvgIcon('my-bell-notification', bellNotification);
    this.matIconRegistry.addSvgIcon('my-bell-empty', bellEmpty);
    this.matIconRegistry.addSvgIcon('my-settings', settings);
    this.matIconRegistry.addSvgIcon('my-email', email);
    this.matIconRegistry.addSvgIcon('my-eye', eye);
    this.matIconRegistry.addSvgIcon('my-eyeoff', eyeoff);
    this.matIconRegistry.addSvgIcon('my-user', user); 
    this.matIconRegistry.addSvgIcon('my-smartphone', smartphone);
    this.matIconRegistry.addSvgIcon('my-check-circle', checkCircle);
    this.matIconRegistry.addSvgIcon('my-cancel-circle', cancelCircle);
    this.matIconRegistry.addSvgIcon('my-delete-circle', deleteCircle);
    this.matIconRegistry.addSvgIcon('my-share-android', shareAndroid);
    this.matIconRegistry.addSvgIcon('my-expand', expand);
    this.matIconRegistry.addSvgIcon('my-cancel2', cancel);
    this.matIconRegistry.addSvgIcon('my-cancelClose', cancelClose);
    this.matIconRegistry.addSvgIcon('my-link', link);
    this.matIconRegistry.addSvgIcon('my-cancelClosito', cancelClosito);
    this.matIconRegistry.addSvgIcon('my-icoLinkWhite', icoLinkWhite);
    this.matIconRegistry.addSvgIcon('my-share-androidBlack', shareAndroidBlack);
    this.matIconRegistry.addSvgIcon('my-cancelBaja', cancelBaja);
    this.width = window.screen.width;
  }

  onChanges(){

  }
  ngOnInit() {
    // Escuchar cada vez que se navega a una nueva ruta
   this.router.events
    .pipe(filter(event => event instanceof NavigationEnd))
    .subscribe(() => {
      // Hacer la consulta cada vez que se navegue
      this.servicioAuth.getTryandBuy().subscribe({
        next: (response) => {
          localStorage.setItem('tryandbuy', JSON.parse(JSON.stringify(response)).active);
          this.tryAndBuySubject.next(response); // Actualiza el BehaviorSubject
        },
        error: (err) => console.error('Error en try-and-buy:', err),
      });
    });
  }

  ngAfterViewInit(){
    this.registerServiceWorker();
    // this.requestNotificationPermission();
  }

  registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/clevertap_sw.js')
          .then(registration => {
            console.log('Service Worker registration successful with scope: ', registration.scope);
          })
          .catch(err => {
            console.log('Service Worker registration failed: ', err);
          });
      });
    }
  }

  requestNotificationPermission() {
    if ('Notification' in window) {
      Notification.requestPermission().then(permission => {
        if (permission !== 'granted') {
          this.showNotificationPrompt();
        }
      });
    }
  }

  showNotificationPrompt() {
    const result = confirm(
      "Would you like to receive notifications?\n\n" +
      "We promise not to spam you.\n\n" +
      "Click OK to enable, Cancel to decline."
    );

    if (result) {
      console.log('User accepted notifications');
    } else {
      console.log('User rejected notifications');
    }
  }
  public width:number = 0;
}
