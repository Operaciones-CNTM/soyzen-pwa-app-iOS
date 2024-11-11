import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatDivider } from '@angular/material/divider';
import { RouterModule } from '@angular/router';
import { Roles } from '@services/auth.service';

@Component({
  selector: 'app-banner',
  standalone: true,
  imports: [
    CommonModule,
    MatDivider,
    RouterModule
  ],
  templateUrl: './banner.component.html',
  styleUrls: ['./banner.component.scss','./banner-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BannerComponent {

  public roles = Roles;
  public role = localStorage.getItem('role');
  public name = localStorage.getItem('name');
  public programSlug= localStorage.getItem('programSlug');

  openLink(){
    window.open("https://5i2obl45shl.typeform.com/to/n61HEIqH?typeform-source=www.google.com", "_blank");
  }
 }
