import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { MatDividerModule } from '@angular/material/divider';
import { RouterModule } from '@angular/router';
import { Roles } from '@services/auth.service';

@Component({
  selector: 'app-welcome-banner',
  standalone: true,
  imports: [
    CommonModule,
    MatDividerModule,
    RouterModule
  ],
  templateUrl: './welcome-banner.component.html',
  styleUrls: ['./welcome-banner.component.scss', './welcome-banner-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class WelcomeBannerComponent {
  public roles = Roles;
  public role = localStorage.getItem('role');
  public name = localStorage.getItem('name');
  public programSlug = localStorage.getItem('programSlug');

  openLink() {
    window.open('https://www.eventbrite.com/e/encuentro-soy-zen-tickets-1030729532747', '_blank');
  }
} 