import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AppComponent } from '../../app.component';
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
  tryandbuy:any
  private router = inject(Router);
constructor(private appComponent: AppComponent){
  this.appComponent.tryAndBuy$.subscribe((tryAndBuy) => {
    this.tryandbuy = tryAndBuy ? tryAndBuy.active : localStorage.getItem('tryandbuy');
  });
  // this.loadTypeformScript()
}
  gotToHome(){

    localStorage.setItem('role', 'guest');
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
}
