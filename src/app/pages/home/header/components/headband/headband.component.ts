import { Router } from '@angular/router';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { UtilsService } from './../../../../../shared/utils/utils.service';
import { Component, HostListener, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { SubscriptionNavigationService } from '@shared/services/subscription-navigation.service';

@Component({
  selector: 'app-headband',
  standalone: true,
  imports: [],
  templateUrl: './headband.component.html',
  styleUrls: ['./headband.component.scss', './headband-mobile.component.scss'],
  host: {
    '[class.headband--sticky]': 'sticky()',
    '[class.headband--figma]': 'figma()',
  },
})
export class HeadbandComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly utilsService = inject(UtilsService);
  private readonly tryAndBuyService = inject(TryAndBuyService);
  private readonly subscriptionNavigationService = inject(SubscriptionNavigationService);

  /** Variante del header nuevo de Contenido no disponible (Figma 2706:7581 / 2731:8159). */
  readonly figma = input(false);

  /** En Explorar el cintillo queda fijo arriba; el resto del header scrollea. */
  readonly sticky = input(false);

  readonly tryAndBuy = toSignal(this.tryAndBuyService.tryAndBuy$);
  readonly isMobile = signal<boolean>(false);

  ngOnInit() {
    this.onResize();
  }

  @HostListener("window:resize", ["$event"])
  onResize() {
    const [isMobile, isTablet] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile || isTablet || window.innerWidth <= 768);
  }

  get isTryAndBuyActive(): boolean {
    return this.tryAndBuy()?.active || false;
  }

  goToTryAndBuyOrPaywall(): void {
    this.subscriptionNavigationService.navigateToSubscription();
  }

}
