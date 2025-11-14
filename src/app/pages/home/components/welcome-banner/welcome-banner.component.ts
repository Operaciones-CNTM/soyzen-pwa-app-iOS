import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { RoleService } from '../../../../services/role.service';

@Component({
  selector: 'app-welcome-banner',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
  ],
  templateUrl: './welcome-banner.component.html',
  styleUrls: ['./welcome-banner.component.scss', './welcome-banner-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class WelcomeBannerComponent {
  readonly roleService = inject(RoleService);
  
  programSlug = localStorage.getItem('programSlug');

  get hasProgram(): boolean {
    return !!this.programSlug && this.programSlug !='null';
  }
} 