import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  HostBinding,
  HostListener,
  inject,
  OnDestroy,
  signal
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { ExternalLinks } from '../../../enums/external-links.enum';
import { environment } from '../../../../../environments/environment';
import { Subject } from 'rxjs';
import { filter, map, takeUntil } from 'rxjs/operators';
import { UtilsService } from '../../../utils/utils.service';
import { TypeConfigGlobal } from '../../../interfaces/config-global.interface';
import { WeglotLanguageService } from '../../../services/weglot-language.service';
import { ExplorarService } from '../../../../pages/explorar/services/explorar.service';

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
  private readonly router = inject(Router);
  private readonly explorarService = inject(ExplorarService);
  private readonly destroy$ = new Subject<void>();

  readonly ExternalLinks = ExternalLinks;
  isActiveTryAndBuy = signal<boolean>(false);
  readonly languageMenuOpen = signal<boolean>(false);
  readonly currentLanguage = this.weglotLanguageService.currentLanguage;
  readonly availableLanguages = this.weglotLanguageService.availableLanguages;

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  readonly isCenteredFooterLayout = computed(() => {
    const url = this.currentUrl();
    return (
      this.explorarService.isExplorarChromeUrl(url) || url.startsWith('/home')
    );
  });

  readonly isHomePage = computed(() => {
    const path = this.currentUrl().split('?')[0];
    return path === '/home' || path === '/home/';
  });

  readonly isExplorarPageOnly = computed(() =>
    this.explorarService.isExplorarChromeUrl(this.currentUrl()),
  );

  /** @deprecated alias — usar isCenteredFooterLayout */
  readonly isExplorarPage = this.isCenteredFooterLayout;

  @HostBinding('class.footer-host--explorar')
  get hostExplorarClass(): boolean {
    return this.isExplorarPageOnly();
  }

  @HostBinding('class.footer-host--home')
  get hostHomeClass(): boolean {
    return this.isHomePage();
  }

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

  private urls = {
    [ExternalLinks.FACEBOOK]: environment.externalLinks.facebook,
    [ExternalLinks.INSTAGRAM]: environment.externalLinks.instagram,
    [ExternalLinks.TIKTOK]: environment.externalLinks.tiktok,
    [ExternalLinks.CONECTIUM]: environment.externalLinks.conectium,
    [ExternalLinks.GOOGLE_PLAY]:
      'https://play.google.com/store/apps/details?id=com.soyzen.myapp',
  };

  goToExternalLink(link: ExternalLinks) {
    const url = this.urls[link];
    if (url) {
      window.open(url, '_blank');
    }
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
