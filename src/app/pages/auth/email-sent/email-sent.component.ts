import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterModule } from '@angular/router';
import { Location } from '@angular/common';

@Component({
  selector: 'app-email-sent',
  standalone: true,
  imports: [
    MatIconModule,
    RouterModule],
  templateUrl: './email-sent.component.html',
  styleUrl: './email-sent.component.scss'
})
export default class EmailSentComponent {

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