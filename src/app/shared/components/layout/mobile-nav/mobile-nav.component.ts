import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs/operators';
import { AuthService } from '@shared/services/auth.service';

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

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  readonly isHomeActive = computed(() =>
    this.currentUrl().startsWith('/home'),
  );

  readonly isExplorarActive = computed(() =>
    this.currentUrl().startsWith('/recursos'),
  );

  readonly isPerfilActive = computed(() =>
    this.currentUrl().startsWith('/profile'),
  );

  navigateToHome(): void {
    this.router.navigate(['/home']);
  }

  navigateToExplorar(): void {
    this.router.navigate(['/recursos']);
  }

  navigateToPerfil(): void {
    if (this.authService.isGuest()) {
      this.router.navigate(['/auth/login']);
    } else {
      this.router.navigate(['/profile']);
    }
  }
}
