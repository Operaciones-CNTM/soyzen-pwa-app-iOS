import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal, ChangeDetectorRef } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AppComponent } from '../../app.component';
import { RoleService } from '../../services/role.service';
import { Roles } from '@shared/services/auth.service';
import { SubscriptionNavigationService } from '@shared/services/subscription-navigation.service';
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
  private readonly roleService = inject(RoleService);
  private readonly subscriptionNavigationService = inject(SubscriptionNavigationService);
  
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

  navigateToSubscription(): void {
    this.subscriptionNavigationService.navigateToSubscription();
  }
  loadTypeformScript() {
    const script = document.createElement('script');
    script.src = 'https://embed.typeform.com/next/embed.js';
    script.async = true;
    document.body.appendChild(script);
  }

}
