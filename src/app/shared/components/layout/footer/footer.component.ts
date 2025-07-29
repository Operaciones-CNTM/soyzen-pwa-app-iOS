import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal, OnDestroy } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ModalService } from '../../../services/modal.service';
import { ExternalLinks } from '../../../enums/external-links.enum';
import { environment } from '../../../../../environments/environment';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { UtilsService } from '../../../utils/utils.service';
import { TypeConfigGlobal } from '../../../interfaces/config-global.interface';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule
  ],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss', 'footer-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent implements OnDestroy {
  private readonly modalService = inject(ModalService);
  private readonly tryAndBuyService = inject(TryAndBuyService);
  private readonly utilsService = inject(UtilsService);
  private readonly destroy$ = new Subject<void>();
  
  readonly ExternalLinks = ExternalLinks;
  isActiveTryAndBuy = signal<boolean>(false);

  constructor() {
    this.tryAndBuyService.tryAndBuy$
      .pipe(takeUntil(this.destroy$))
      .subscribe((tryAndBuy) => {
        this.isActiveTryAndBuy.set(tryAndBuy?.active);
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  openTermsAndConditions() {
    this.modalService.openTermsAndConditions({
      panelClass: 'custom-bottom-sheet'
    });
  }

  openTermsAndConditionsTryAndBuy() {
    this.modalService.openTermsAndConditionsTryAndBuy({
      panelClass: 'custom-bottom-sheet'
    });
  }

  openCookiePolicy() {
    this.modalService.openCookiePolicy({
      panelClass: 'custom-bottom-sheet'
    });
  }

  openPrivacyPolicy() {
    this.modalService.openPrivacyPolicy({
      panelClass: 'custom-bottom-sheet'
    });
  }

  private urls = {
    [ExternalLinks.FACEBOOK]: environment.externalLinks.facebook,
    [ExternalLinks.INSTAGRAM]: environment.externalLinks.instagram,
    [ExternalLinks.TIKTOK]: environment.externalLinks.tiktok,
    [ExternalLinks.CONECTIUM]: environment.externalLinks.conectium
  };
  goToExternalLink(link: ExternalLinks) {
    const url = this.urls[link];
    if (url) {
      window.open(url, '_blank');
    }
  }

  scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  // Métodos getter para los títulos - se usan en el template
  get termsAndConditionsTitle(): string {
    return this.utilsService.getDefaultTermsTitle(TypeConfigGlobal.TermsAndConditions);
  }

  get cookiePolicyTitle(): string {
    return this.utilsService.getDefaultTermsTitle(TypeConfigGlobal.CookiePolicy);
  }

  get privacyPolicyTitle(): string {
    return this.utilsService.getDefaultTermsTitle(TypeConfigGlobal.PrivacyPolicy);
  }

  get termsAndConditionsTryAndBuyTitle(): string {
    return this.utilsService.getDefaultTermsTitle(TypeConfigGlobal.TermsAndConditionsTryAndBuy);
  }
}

