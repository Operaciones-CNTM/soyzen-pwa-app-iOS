import { Router } from '@angular/router';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { UtilsService } from './../../../../../shared/utils/utils.service';
import { Component, HostListener, inject, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-headband',
  standalone: true,
  imports: [],
  templateUrl: './headband.component.html',
  styleUrls: ['./headband.component.scss', './headband-mobile.component.scss'],
})
export class HeadbandComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly utilsService = inject(UtilsService);
  private readonly tryAndBuyService = inject(TryAndBuyService);

  readonly tryAndBuy = toSignal(this.tryAndBuyService.tryAndBuy$);
  readonly isMobile = signal<boolean>(false);

  ngOnInit() {
    this.onResize();
  }

  @HostListener("window:resize", ["$event"])
  onResize() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }

  get isTryAndBuyActive(): boolean {
    return this.tryAndBuy()?.active || false;
  }

  goToTryAndBuyOrPaywall(): void {
    this.router.navigate(this.isTryAndBuyActive ? ['/auth/free-trial'] : ['/paywall']);
  }

}
