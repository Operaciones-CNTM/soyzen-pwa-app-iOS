import { UtilsService } from './../../../../shared/utils/utils.service';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, HostListener, inject, signal } from '@angular/core';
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
  readonly utilsService = inject(UtilsService);

  isMobile = signal<boolean>(false);
  programSlug = localStorage.getItem('programSlug');

  @HostListener("window:resize")
  onResize(): void {
    const [isMobile, isTable] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile || isTable);
  }

  get hasProgram(): boolean {
    return this.roleService.isSubscriberOrRegistered && !!this.programSlug && this.programSlug !='null';
  }
} 