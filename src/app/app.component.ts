import { Component, CUSTOM_ELEMENTS_SCHEMA, inject, OnInit, OnDestroy, AfterViewInit } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { MatIconRegistry } from "@angular/material/icon";
import { DomSanitizer } from '@angular/platform-browser';
import { UserServiceService } from '@shared/services/userService.service';
import { filter, Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { PwaNotificationComponent } from '@shared/components/pwa-notification/pwa-notification.component';


@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, PwaNotificationComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  schemas:[CUSTOM_ELEMENTS_SCHEMA]
})
export class AppComponent implements OnInit, OnDestroy, AfterViewInit {
  title = 'soyZen';
  public servicioAuth = inject(UserServiceService);
  private tryAndBuyService = inject(TryAndBuyService);
  public width: number = 0;
  
  private subscriptions: Subscription[] = [];
  
  constructor(
    private matIconRegistry: MatIconRegistry,
    private sanitizer: DomSanitizer,
    private router: Router
  ) {
    // Registrar todos los íconos SVG
    this.registerIcons();
    
    // Configurar el servicio de Auth
    const role = localStorage.getItem('role');
    if(!role){
      localStorage.setItem('role', 'guest');
    }
  }
  
  ngOnInit() {
    // Detectar tamaño de pantalla para responsive design
    this.width = window.innerWidth;
    window.addEventListener('resize', () => {
      this.width = window.innerWidth;
    });
    
    // Escuchar cada vez que se navega a una nueva ruta
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        // Hacer la consulta cada vez que se navegue
        this.loadTryAndBuyConfig();
      });
  }
  
  ngAfterViewInit() {
    this.registerServiceWorker();
  }
  
  ngOnDestroy() {
    // Limpiar todas las suscripciones
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }
  
  registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/clevertap_sw.js')
          .then()
          .catch(err => {
            console.error('Service Worker registration failed: ', err);
          });
      });
    }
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
    const checkTry = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/CheckTry.svg');
    const cancelOutline = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/cancel-outline.svg');
    const checkWhite = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/check-circled-outline-white.svg');
    const editPencil = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/edit-pencil.svg');
    const viewCozy = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/view_cozy.svg');
    const viewHeadline = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/view_headline.svg');
    const conectium = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/conectium.svg');
    const google = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/google-icon.svg');
    const facebook = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/facebook-icon.svg');
    const digitel = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/digitel.svg');
    const movistar = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/movistar.svg');
    const digitelOutline = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/digitel-outline.svg');
    const movistarOutline = this.sanitizer.bypassSecurityTrustResourceUrl('/assets/images/icons/movistar-outline.svg');
    
    this.matIconRegistry.addSvgIcon('my-cancelOriginal', safeIconUrl);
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
    this.matIconRegistry.addSvgIcon('my-cancel', cancel);
    this.matIconRegistry.addSvgIcon('my-cancelClose', cancelClose);
    this.matIconRegistry.addSvgIcon('my-link', link);
    this.matIconRegistry.addSvgIcon('my-cancelClosito', cancelClosito);
    this.matIconRegistry.addSvgIcon('my-icoLinkWhite', icoLinkWhite);
    this.matIconRegistry.addSvgIcon('my-share-androidBlack', shareAndroidBlack);
    this.matIconRegistry.addSvgIcon('my-cancelBaja', cancelBaja);
    this.matIconRegistry.addSvgIcon('my-check-try', checkTry);
    this.matIconRegistry.addSvgIcon('my-cancelOutline', cancelOutline);
    this.matIconRegistry.addSvgIcon('my-check-white', checkWhite);
    this.matIconRegistry.addSvgIcon('my-icon-square', viewCozy);
    this.matIconRegistry.addSvgIcon('my-icon-list', viewHeadline);
    this.matIconRegistry.addSvgIcon('my-edit-pencil', editPencil);
    this.matIconRegistry.addSvgIcon('conectium', conectium);
    this.matIconRegistry.addSvgIcon('google-icon', google);
    this.matIconRegistry.addSvgIcon('facebook-icon', facebook);
    this.matIconRegistry.addSvgIcon('digitel-icon', digitel);
    this.matIconRegistry.addSvgIcon('movistar-icon', movistar);
    this.matIconRegistry.addSvgIcon('digitel-outline-icon', digitelOutline);
    this.matIconRegistry.addSvgIcon('movistar-outline-icon', movistarOutline);
  }
  
  requestNotificationPermission() {
    if ('Notification' in window) {
      Notification.requestPermission().then();
    }
  }
  
  showNotificationPrompt() {
    // Esta función se puede llamar desde la UI para pedir permisos
    this.requestNotificationPermission();
  }
  
  // Getter para exponer el observable del servicio
  public get tryAndBuy$() {
    return this.tryAndBuyService.tryAndBuy$;
  }

  // Método para cargar la configuración del try-and-buy
  private loadTryAndBuyConfig() {
    this.tryAndBuyService.loadTryAndBuyConfig();
  }
}
