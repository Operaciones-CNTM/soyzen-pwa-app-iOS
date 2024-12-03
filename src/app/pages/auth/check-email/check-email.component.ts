import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterModule } from '@angular/router';
import { Location } from '@angular/common';

@Component({
  selector: 'app-check-email',
  standalone: true,
  imports: [
    MatIconModule,
    RouterModule],
  templateUrl: './check-email.component.html',
  styleUrl: './check-email.component.scss'
})
export default class CheckEmailComponent {

  private router = inject(Router);

  constructor(
    private location: Location
  ) { }

  goBack() {
    this.location.back();
  }
  goToLogin() {

    this.router.navigate(['/auth/login'])  }
  goToHome() {

    this.router.navigate(['/home'])  }

}
