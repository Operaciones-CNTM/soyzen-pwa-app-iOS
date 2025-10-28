import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal, ChangeDetectorRef } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AppComponent } from '../../app.component';
import { ClevertapService } from '@shared/services/clevertap.service';
import { RoleService } from '../../services/role.service';
import { Roles } from '@shared/services/auth.service';
@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
  ],
  templateUrl: './landing.component.html',
  styleUrls: ['./landing.component.scss','./landing-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingComponent {
  tryandbuy: boolean = false;
  private router = inject(Router);
  public email = signal<string | null>('');
  public phone = signal<string | null>('');
  public role = signal<string | null>('');
  clevertapService = inject(ClevertapService);
  private readonly roleService = inject(RoleService);
  
constructor(
  private appComponent: AppComponent,
  private cdr: ChangeDetectorRef
){
  this.appComponent.tryAndBuy$.subscribe((tryAndBuy) => {
    this.tryandbuy = tryAndBuy ? tryAndBuy.active : false;
    // Forzar la detección de cambios después de actualizar el estado
    this.cdr.markForCheck();
  });
  this.email.set(localStorage.getItem('email'));
  this.role.set( localStorage.getItem('role'));
  this.phone.set(localStorage.getItem('phone'));
  // this.loadTypeformScript()
}
  gotToHome(){

    this.roleService.role = Roles.GUEST;
    this.router.navigateByUrl('/home').then(() => {
      window.location.reload();
    });
  }
  loadTypeformScript() {
    const script = document.createElement('script');
    script.src = 'https://embed.typeform.com/next/embed.js';
    script.async = true;
    document.body.appendChild(script);
  }

  sendEventClevertapTryAndBuy(){
    if (this.tryandbuy) {
      const userId= this.phone() ?? this.email()
        const dataClevertap = {
        timestamp: new Date(),
        user_id: userId ?? '',
        device_type: this.clevertapService.detectDevice(),
        user_subscription: this.role() ?? 'guest'
      }
      this.clevertapService.sendEvent("Try And Buy", dataClevertap);
    }
  }
}
