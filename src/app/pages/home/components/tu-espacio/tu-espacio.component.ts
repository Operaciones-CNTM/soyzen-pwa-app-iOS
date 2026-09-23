import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { AuthService, Roles } from '@shared/services/auth.service';
import { RoleService } from '../../../../services/role.service';
import { DailyMotivationService } from '@services/daily-motivation.service';
import { GamificationService } from '@shared/services/gamification.service';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { SubscriptionNavigationService } from '@shared/services/subscription-navigation.service';
import { UtilsService } from '@shared/utils/utils.service';
import { StreakStatusCardComponent } from '@shared/components/streak-status-card/streak-status-card.component';
import { GamificationCardState } from '@shared/enums/gamification.enum';
import { PostMediaType } from '@interfaces/post';
import {
  DEFAULT_QUOTE,
} from '../../banner/banner.component';
import { FullscreenDialogComponent } from '../../banner/fullscreen-dialog/fullscreen-dialog.component';
import { ShareDialogComponent } from '../../banner/share-dialog/share-dialog.component';
import { PreviewMobileComponent } from '../../banner/preview-mobile/preview-mobile.component';
import { DailyRecommendation } from './daily-recommendation.model';
import { DailyRecommendationService } from './daily-recommendation.service';
import { TU_ESPACIO_QUOTE_GRADIENT } from './tu-espacio.constants';

@Component({
  selector: 'app-tu-espacio',
  standalone: true,
  imports: [
    CommonModule,
    MatDialogModule,
    MatIconModule,
    RouterLink,
    StreakStatusCardComponent,
  ],
  templateUrl: './tu-espacio.component.html',
  styleUrls: ['./tu-espacio.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TuEspacioComponent implements OnInit {
  private static readonly MOBILE_NAME_MAX_LENGTH = 10;

  private readonly authService = inject(AuthService);
  private readonly roleService = inject(RoleService);
  private readonly dailyMotivationService = inject(DailyMotivationService);
  private readonly dailyRecommendationService = inject(
    DailyRecommendationService,
  );
  private readonly gamificationService = inject(GamificationService);
  private readonly tryAndBuyService = inject(TryAndBuyService);
  private readonly subscriptionNavigationService = inject(
    SubscriptionNavigationService,
  );
  private readonly utilsService = inject(UtilsService);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  readonly tryAndBuy = toSignal(this.tryAndBuyService.tryAndBuy$);
  readonly isMobile = signal(false);
  readonly quote = signal(DEFAULT_QUOTE);
  readonly background = signal<string | undefined>(undefined);
  readonly recommendation = signal<DailyRecommendation | null>(null);
  readonly loading = signal(true);

  readonly isGuest = computed(
    () => !this.authService.isAuthenticated(),
  );

  readonly isAuthenticated = computed(() => this.authService.isAuthenticated());

  readonly isSubscriber = computed(
    () => this.roleService.roleSignal() === Roles.SUBSCRIBE,
  );

  readonly userDisplayName = computed(() => {
    const raw =
      this.authService.authData()?.userAuth?.firstname ||
      localStorage.getItem('name') ||
      '';
    const name = this.capitalizeFirstLetter(raw);
    if (
      this.isMobile() &&
      name.length > TuEspacioComponent.MOBILE_NAME_MAX_LENGTH
    ) {
      return name.slice(0, TuEspacioComponent.MOBILE_NAME_MAX_LENGTH);
    }
    return name;
  });

  readonly greeting = computed(() => {
    if (this.isGuest()) {
      return 'Bienvenido';
    }
    const name = this.userDisplayName();
    return name ? `Hola, ${name}` : 'Hola';
  });

  private capitalizeFirstLetter(value: string): string {
    const trimmed = (value || '').trim();
    if (!trimmed) {
      return '';
    }
    return trimmed.charAt(0).toLocaleUpperCase('es-ES') + trimmed.slice(1);
  }

  readonly showGuestCta = computed(
    () => this.isGuest() && !this.isMobile(),
  );

  readonly showGamification = computed(() => {
    if (!this.isAuthenticated()) {
      return false;
    }
    // En móvil suscriptor la card vive en "Selección para ti"
    if (this.isMobile() && this.isSubscriber()) {
      return false;
    }
    return true;
  });

  readonly guestCtaText = computed(() =>
    this.tryAndBuy()?.active ? 'Prueba gratis' : 'Suscribirme',
  );

  readonly streakCount = computed(
    () =>
      this.gamificationService.gamificationState()?.streak?.currentCount ?? 0,
  );

  readonly gamificationCardState = computed(
    () =>
      this.gamificationService.gamificationState()?.cardState ??
      GamificationCardState.NEW,
  );

  readonly quoteCardStyle = computed(() => ({
    background: TU_ESPACIO_QUOTE_GRADIENT,
  }));

  readonly hasRecommendation = computed(() => !!this.recommendation());

  readonly recommendationImage = computed(() => {
    const thumb = this.recommendation()?.postDetail?.thumbnail;
    return thumb || 'assets/images/tu-espacio/reco-fallback.png';
  });

  readonly recommendationLabel = computed(() => {
    const type = this.recommendation()?.postType?.name;
    if (type === PostMediaType.audio) {
      return 'audio recomendado del día';
    }
    if (type === PostMediaType.blog) {
      return 'lectura recomendada del día';
    }
    return 'video recomendado del día';
  });

  readonly recommendationCta = computed(() => 'Ver ahora');

  ngOnInit(): void {
    this.updateViewport();
    this.loadQuote();
    this.loadRecommendation();
  }

  @HostListener('window:resize')
  onResize(): void {
    this.updateViewport();
  }

  openFullscreen(): void {
    this.dialog.open(FullscreenDialogComponent, {
      maxWidth: '100vw',
      maxHeight: '100vh',
      height: '100%',
      width: '100%',
      panelClass: 'fullscreen-dialog-container',
      backdropClass: 'fullscreen-dialog-backdrop',
      disableClose: true,
      autoFocus: false,
      data: {
        quote: this.quote(),
        background: TU_ESPACIO_QUOTE_GRADIENT,
      },
    });
  }

  onShare(): void {
    if (this.isMobile()) {
      this.dialog.open(PreviewMobileComponent, {
        maxWidth: '100vw',
        maxHeight: '100vh',
        height: '100%',
        width: '100%',
        panelClass: 'preview-mobile-dialog',
        hasBackdrop: false,
        autoFocus: false,
        disableClose: false,
        data: {
          quote: this.quote(),
          background: TU_ESPACIO_QUOTE_GRADIENT,
        },
      });
      return;
    }

    this.dialog.open(ShareDialogComponent, {
      width: '600px',
      panelClass: 'share-dialog-container',
      hasBackdrop: true,
      backdropClass: 'share-dialog-backdrop',
      autoFocus: false,
      disableClose: false,
      data: { quote: `"${this.quote()}"` },
    });
  }

  openRecommendation(): void {
    const item = this.recommendation();
    if (!item?.slug) {
      return;
    }

    const postTypeName = item.postType?.name;
    if (postTypeName === PostMediaType.blog) {
      void this.router.navigateByUrl(`home/${item.slug}`);
      return;
    }

    if (
      postTypeName === PostMediaType.video ||
      postTypeName === PostMediaType.audio
    ) {
      const slugParts = item.slug.split('/');
      if (slugParts.length >= 3) {
        void this.router.navigate([
          '/home',
          slugParts[0],
          slugParts[1],
          slugParts[2],
        ]);
        return;
      }
    }

    void this.router.navigateByUrl(`/home/${item.slug}`);
  }

  goToSubscription(): void {
    this.subscriptionNavigationService.navigateToSubscription();
  }

  private loadQuote(): void {
    this.dailyMotivationService.getDailyMotivation().subscribe({
      next: (response) => {
        this.quote.set(response?.phrase?.content ?? DEFAULT_QUOTE);
        this.background.set(response?.background?.color);
      },
      error: () => {
        this.quote.set(DEFAULT_QUOTE);
        this.background.set(undefined);
      },
    });
  }

  private loadRecommendation(): void {
    this.dailyRecommendationService.getDailyRecommendation().subscribe({
      next: (data) => {
        this.recommendation.set(data ?? null);
        this.loading.set(false);
      },
      error: () => {
        this.recommendation.set(null);
        this.loading.set(false);
      },
    });
  }

  private updateViewport(): void {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile || window.innerWidth < 768);
  }
}
