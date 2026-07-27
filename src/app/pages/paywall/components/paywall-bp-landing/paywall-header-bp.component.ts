import { Component, DestroyRef, OnInit, inject, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SessionManagementComponent } from '../../../home/header/components/session-management/session-management.component';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { UrlParamManagerService } from '../../../../services/url-param-manager.service';

@Component({
  selector: 'app-paywall-header-bp',
  standalone: true,
  imports: [CommonModule, RouterLink, SessionManagementComponent],
  templateUrl: './paywall-header-bp.component.html',
  styleUrl: './paywall-header-bp.component.scss',
})
export class PaywallHeaderBpComponent implements OnInit {
  private readonly tryAndBuyService = inject(TryAndBuyService);
  private readonly urlParamManager = inject(UrlParamManagerService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  readonly ctaClick = output<void>();
  readonly tryAndBuyActive = signal(false);
  readonly ctaLabel = signal('Suscríbete');

  ngOnInit(): void {
    this.tryAndBuyService
      .getCurrentOrgetTryAndBuyConfig()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((config) => {
        const isActive = !!config?.active;
        this.tryAndBuyActive.set(isActive);
        this.ctaLabel.set(isActive ? 'Prueba gratis' : 'Suscríbete');
      });
  }

  onCtaClick(): void {
    this.urlParamManager.skipBpLanding = true;
    this.ctaClick.emit();
    const bp = this.urlParamManager.bp;
    void this.router.navigate(['/paywall'], {
      queryParams: bp ? { bp } : {},
    });
  }

  onLogout(): void {
    // session-management ya ejecuta AuthService.logout()
  }
}
