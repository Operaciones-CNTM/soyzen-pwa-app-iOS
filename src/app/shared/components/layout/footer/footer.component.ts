import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  HostListener,
  inject,
  OnDestroy,
  signal
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ExternalLinks } from '../../../enums/external-links.enum';
import { environment } from '../../../../../environments/environment';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { UtilsService } from '../../../utils/utils.service';
import { TypeConfigGlobal } from '../../../interfaces/config-global.interface';
import { WeglotLanguageService } from '../../../services/weglot-language.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
  ],
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss', 'footer-mobile.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent implements OnDestroy, AfterViewInit {
  private readonly tryAndBuyService = inject(TryAndBuyService);
  private readonly utilsService = inject(UtilsService);
  private readonly weglotLanguageService = inject(WeglotLanguageService);
  private readonly destroy$ = new Subject<void>();

  readonly ExternalLinks = ExternalLinks;
  isActiveTryAndBuy = signal<boolean>(false);
  readonly languageMenuOpen = signal<boolean>(false);
  readonly currentLanguage = this.weglotLanguageService.currentLanguage;
  readonly availableLanguages = this.weglotLanguageService.availableLanguages;

  constructor() {
    this.tryAndBuyService.tryAndBuy$
      .pipe(takeUntil(this.destroy$))
      .subscribe((tryAndBuy) => {
        this.isActiveTryAndBuy.set(tryAndBuy?.active || false);
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  ngAfterViewInit(): void {
    this.weglotLanguageService.init();
  }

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

  private static readonly DEFAULT_GOOGLE_PLAY_URL =
    'https://play.google.com/store/apps/details?id=com.soyzen.myapp';

  private urls = {
    [ExternalLinks.FACEBOOK]: environment.externalLinks.facebook,
    [ExternalLinks.INSTAGRAM]: environment.externalLinks.instagram,
    [ExternalLinks.TIKTOK]: environment.externalLinks.tiktok,
    [ExternalLinks.CONECTIUM]: environment.externalLinks.conectium,
    [ExternalLinks.APP_STORE]: environment.externalLinks.appStore,
    [ExternalLinks.GOOGLE_PLAY]:
      environment.externalLinks.googlePlay ||
      FooterComponent.DEFAULT_GOOGLE_PLAY_URL,
  };

  goToExternalLink(link: ExternalLinks) {
    const url = this.urls[link] || this.getFallbackUrl(link);
    if (url) {
      window.open(url, '_blank');
    }
  }

  private getFallbackUrl(link: ExternalLinks): string {
    if (link === ExternalLinks.GOOGLE_PLAY) {
      return FooterComponent.DEFAULT_GOOGLE_PLAY_URL;
    }
    return '';
  }

  toggleLanguageMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.languageMenuOpen.update((isOpen) => !isOpen);
  }

  selectLanguage(language: string, event: MouseEvent): void {
    event.stopPropagation();
    this.languageMenuOpen.set(false);
    void this.weglotLanguageService.switchLanguage(language);
  }

  getLanguageLabel(language: string): string {
    return this.weglotLanguageService.getLanguageLabel(language);
  }

  getLanguagePrefix(language: string): string {
    if (!language) return '';
    return language.split('-')[0].toUpperCase();
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.languageMenuOpen.set(false);
  }
}
