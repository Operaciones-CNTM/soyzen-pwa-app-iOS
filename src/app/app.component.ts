import { Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { MatIconRegistry } from "@angular/material/icon";
import { DomSanitizer } from '@angular/platform-browser';
import { UserServiceService } from '@shared/services/userService.service';
import { environment } from '../environments/environment';
import { BehaviorSubject, filter } from 'rxjs';
import { PwaInstallDialogComponent } from '@shared/components/pwa-install-dialog/pwa-install-dialog.component';
import { CommonModule } from '@angular/common';
import { PwaInstallService } from '@shared/services/pwa-install.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, PwaInstallDialogComponent, CommonModule],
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
  public pwaInstallService = inject(PwaInstallService); // Inyectar el servicio para asegurar su inicialización
  
  constructor(private matIconRegistry: MatIconRegistry,private sanitizer: DomSanitizer,private router: Router) {
    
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

    const role = localStorage.getItem('role');
    if(!role){
      localStorage.setItem('role', 'guest');
    }
    // document.addEventListener('contextmenu', event => event.preventDefault());

    this.servicioAuth.getTryandBuy().subscribe((response:any)=>{

    })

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
