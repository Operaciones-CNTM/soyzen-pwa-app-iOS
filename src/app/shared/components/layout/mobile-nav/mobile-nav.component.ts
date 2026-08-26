import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs/operators';
import { AuthService } from '@shared/services/auth.service';
import { ExplorarService } from '../../../../pages/explorar/services/explorar.service';

@Component({
  selector: 'app-mobile-nav',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './mobile-nav.component.html',
  styleUrl: './mobile-nav.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileNavComponent {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly explorarService = inject(ExplorarService);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  readonly isHomeActive = computed(() => {
    const path = this.currentUrl().split('?')[0];
    return path === '/home' || path === '/home/';
  });

  readonly isExplorarActive = computed(() =>
    this.explorarService.isExplorarChromeUrl(this.currentUrl()),
  );

  readonly isPerfilActive = computed(() =>
    this.currentUrl().startsWith('/profile'),
  );

  navigateToHome(): void {
    this.router.navigate(['/home']);
  }

  navigateToExplorar(): void {
    this.router.navigate(['/explorar']);
  }

  navigateToPerfil(): void {
    if (this.authService.isGuest()) {
      this.router.navigate(['/auth/login']);
    } else {
      this.router.navigate(['/profile']);
    }
  }
}
