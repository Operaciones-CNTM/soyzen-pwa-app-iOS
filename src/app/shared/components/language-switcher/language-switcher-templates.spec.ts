import { CommonModule } from '@angular/common';
import { Component, NO_ERRORS_SCHEMA, Type, input, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { BreakpointObserver } from '@angular/cdk/layout';
import { EMPTY, of } from 'rxjs';
import HeaderComponent from '../../../pages/home/header/header.component';
import { WelcomeBannerComponent } from '../../../pages/home/components/welcome-banner/welcome-banner.component';
import { TuEspacioComponent } from '../../../pages/home/components/tu-espacio/tu-espacio.component';
import { DailyRecommendationService } from '../../../pages/home/components/tu-espacio/daily-recommendation.service';
import { OnboardingStateService } from '../../../pages/onboarding/services/onboarding-state.service';
import LoginComponent from '../../../pages/auth/login/login.component';
import SignupComponent from '../../../pages/auth/signup/signup.component';
import { AuthService } from '@shared/services/auth.service';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { SubscriptionNavigationService } from '@shared/services/subscription-navigation.service';
import { GamificationService } from '@shared/services/gamification.service';
import { FirebaseAuthService } from '@shared/services/firebase-auth.service';
import { LocationService } from '@shared/services/location.service';
import { SnackbarService } from '@shared/services/snackbar.service';
import { DailyMotivationService } from '@services/daily-motivation.service';
import { PaywallHeaderComponent } from '../../../pages/paywall/components/paywall-header/paywall-header.component';
import { PaywallPaymentMobileComponent } from '../../../pages/paywall-payment-mobile/paywall-payment-mobile.component';
import { ExplorarService } from '../../../pages/explorar/services/explorar.service';
import { RoleService } from '../../../services/role.service';
import { ModalService } from '@shared/services/modal.service';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { UtilsService } from '@shared/utils/utils.service';
import { FooterComponent } from '../layout/footer/footer.component';

// Render each real parent template, but leave unrelated children shallow.
// An empty switcher stub makes any parent-owned dropdown detectable directly.
@Component({ selector: 'app-language-switcher', standalone: true, template: '' })
class LanguageSwitcherStubComponent {
  readonly variant = input('player');
  readonly mobile = input(false);
}

describe('Shared language switcher adoption', () => {
  const cases: { name: string; component: Type<unknown>; mobile: boolean; variant: string }[] = [
    { name: 'desktop header', component: HeaderComponent, mobile: false, variant: 'header' },
    { name: 'mobile header', component: HeaderComponent, mobile: true, variant: 'header' },
    { name: 'desktop paywall header', component: PaywallHeaderComponent, mobile: false, variant: 'paywall' },
    { name: 'mobile paywall header', component: PaywallHeaderComponent, mobile: true, variant: 'paywall' },
    { name: 'payment mobile', component: PaywallPaymentMobileComponent, mobile: true, variant: 'paywall' },
  ];

  for (const { name, component, mobile, variant } of cases) {
    it(`${name} delegates dropdown markup to a shared instance`, async () => {
      spyOn(localStorage, 'getItem').and.returnValue(null);
      TestBed.configureTestingModule({
        imports: [component],
        providers: [
          { provide: Router, useValue: { events: EMPTY, url: '/home' } },
          { provide: ActivatedRoute, useValue: { snapshot: { data: { data: {
            stripeProducts: [], tryAndBuy: null, countryCode: 'VE',
          } } } } },
          { provide: UtilsService, useValue: { detectDevice: () => [mobile, false] } },
          { provide: WeglotLanguageService, useValue: { init: () => undefined } },
          { provide: RoleService, useValue: { roleSignal: signal('guest') } },
          { provide: ExplorarService, useValue: {
            pageTitle: signal('Explorar'), isExplorarChromeUrl: () => false,
          } },
          { provide: ModalService, useValue: {} },
        ],
      }).overrideComponent(component, {
        set: {
          imports: [CommonModule, LanguageSwitcherStubComponent],
          schemas: [NO_ERRORS_SCHEMA],
        },
      });
      await TestBed.compileComponents();

      const fixture = TestBed.createComponent(component);
      fixture.detectChanges();
      // Force the header's desktop case independently of the Karma viewport.
      if (fixture.componentInstance instanceof HeaderComponent) {
        fixture.componentInstance.isMobile.set(mobile);
        fixture.detectChanges();
      }

      const switchers = fixture.debugElement.queryAll(By.directive(LanguageSwitcherStubComponent));
      expect(switchers.length).toBe(1);
      expect(switchers[0].componentInstance.variant()).toBe(variant);
      expect(switchers[0].componentInstance.mobile()).toBe(mobile);
      expect(fixture.nativeElement.querySelector('.language-dropdown')).toBeNull();
      expect(fixture.nativeElement.querySelector('.language-switcher-wrapper')).toBeNull();
    });
  }
});

describe('Language switcher outside the app header', () => {
  const findSwitchers = (fixture: ComponentFixture<unknown>) =>
    fixture.debugElement.queryAll(By.directive(LanguageSwitcherStubComponent));

  async function render<T>(component: Type<T>, opts: { role: string; mobile: boolean }) {
    spyOn(localStorage, 'getItem').and.returnValue(null);
    const isSubscriber = opts.role === 'subscribe';
    TestBed.configureTestingModule({
      imports: [component],
      providers: [
        { provide: Router, useValue: { events: EMPTY, url: '/home', navigate: () => Promise.resolve(true) } },
        { provide: UtilsService, useValue: {
          detectDevice: () => [opts.mobile, false],
          getCurrentTime: () => new Date(),
          getDayPeriod: () => 'MORNING',
        } },
        { provide: RoleService, useValue: {
          roleSignal: signal(opts.role),
          isSubscriber,
          isGuest: opts.role === 'guest',
        } },
        { provide: AuthService, useValue: {
          authData: signal({ loading: false, userAuth: null }),
          isAuthenticated: () => opts.role !== 'guest',
        } },
        { provide: TryAndBuyService, useValue: { tryAndBuy$: of(null) } },
        { provide: OnboardingStateService, useValue: { hasCompletedOnboardingSignal: signal(false) } },
        { provide: SubscriptionNavigationService, useValue: { navigateToSubscription: () => undefined } },
        { provide: DailyMotivationService, useValue: { getDailyMotivation: () => of(null) } },
        { provide: DailyRecommendationService, useValue: { getDailyRecommendation: () => of(null) } },
        { provide: GamificationService, useValue: { gamificationState: signal(null) } },
        { provide: MatDialog, useValue: {} },
        { provide: FirebaseAuthService, useValue: {} },
        { provide: LocationService, useValue: { isGeoLocationEnabled: false } },
        { provide: SnackbarService, useValue: {} },
        { provide: ModalService, useValue: {} },
        { provide: BreakpointObserver, useValue: { observe: () => of({ matches: opts.mobile, breakpoints: {} }) } },
      ],
    }).overrideComponent(component, {
      set: {
        imports: [CommonModule, LanguageSwitcherStubComponent],
        schemas: [NO_ERRORS_SCHEMA],
      },
    });
    await TestBed.compileComponents();
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    return fixture;
  }

  it('guest home hero over the video uses the light (paywall) variant', async () => {
    const fixture = await render(WelcomeBannerComponent, { role: 'guest', mobile: false });
    // Depends on the hero's on-screen position; force the top-of-page state.
    fixture.componentInstance.isDesktopHeroNavSolid.set(false);
    fixture.detectChanges();
    const switchers = findSwitchers(fixture);
    expect(switchers.length).toBe(1);
    expect(switchers[0].componentInstance.variant()).toBe('paywall');
    expect(switchers[0].componentInstance.mobile()).toBeFalse();
  });

  it('guest home hero renders the switcher last: Ingresar, CTA, globe', async () => {
    const fixture = await render(WelcomeBannerComponent, { role: 'guest', mobile: false });
    const actions = fixture.nativeElement.querySelector('.hero-nav__actions') as HTMLElement;
    const order = Array.from(actions.children).map((child) => child.classList[0] ?? child.tagName);
    expect(order).toEqual(['hero-nav__login', 'hero-nav__cta', 'hero-nav__language']);
  });

  it('registered home hero keeps the CTA and puts the switcher last', async () => {
    const fixture = await render(WelcomeBannerComponent, { role: 'register', mobile: true });
    const actions = fixture.nativeElement.querySelector('.hero-nav__actions') as HTMLElement;
    const order = Array.from(actions.children).map((child) => child.classList[0] ?? child.tagName);
    expect(order).toEqual(['hero-nav__cta', 'hero-nav__language']);
  });

  it('guest home hero switches to the dark (header) variant once the nav is solid', async () => {
    const fixture = await render(WelcomeBannerComponent, { role: 'guest', mobile: false });
    fixture.componentInstance.isDesktopHeroNavSolid.set(true);
    fixture.detectChanges();
    expect(findSwitchers(fixture)[0].componentInstance.variant()).toBe('header');
  });

  it('registered mobile home hero uses the compact header variant', async () => {
    const fixture = await render(WelcomeBannerComponent, { role: 'register', mobile: true });
    const switchers = findSwitchers(fixture);
    expect(switchers.length).toBe(1);
    expect(switchers[0].componentInstance.variant()).toBe('header');
    expect(switchers[0].componentInstance.mobile()).toBeTrue();
  });

  it('subscriber home shows the switcher in the Tu Espacio fixed bar', async () => {
    const fixture = await render(TuEspacioComponent, { role: 'subscribe', mobile: false });
    const switchers = findSwitchers(fixture);
    expect(switchers.length).toBe(1);
    expect(switchers[0].componentInstance.variant()).toBe('header');
    expect(fixture.nativeElement.querySelector('.tu-espacio__fixed-bar app-language-switcher')).not.toBeNull();
  });

  it('Tu Espacio does not duplicate the switcher for non-subscribers', async () => {
    const fixture = await render(TuEspacioComponent, { role: 'register', mobile: false });
    expect(findSwitchers(fixture).length).toBe(0);
  });

  for (const { name, component } of [
    { name: 'login', component: LoginComponent },
    { name: 'signup', component: SignupComponent },
  ] as { name: string; component: Type<unknown> }[]) {
    for (const mobile of [false, true]) {
      it(`${name} (${mobile ? 'mobile' : 'desktop'}) shows the switcher in its header`, async () => {
        const fixture = await render(component, { role: 'guest', mobile });
        const switchers = findSwitchers(fixture);
        expect(switchers.length).toBe(1);
        expect(switchers[0].componentInstance.variant()).toBe('header');
        expect(switchers[0].componentInstance.mobile()).toBe(mobile);
      });
    }
  }
});

describe('Footer language switcher', () => {
  it('renders a desktop pill on the legal row and a mobile pill before the store badges', async () => {
    TestBed.configureTestingModule({
      imports: [FooterComponent],
      providers: [
        { provide: Router, useValue: { events: EMPTY, url: '/home' } },
        { provide: TryAndBuyService, useValue: { tryAndBuy$: of(null) } },
        { provide: UtilsService, useValue: { getDefaultTermsTitle: () => 'Términos' } },
        { provide: WeglotLanguageService, useValue: { init: () => undefined } },
        { provide: ExplorarService, useValue: { isExplorarChromeUrl: () => false } },
      ],
    }).overrideComponent(FooterComponent, {
      set: {
        imports: [CommonModule, LanguageSwitcherStubComponent],
        schemas: [NO_ERRORS_SCHEMA],
      },
    });
    await TestBed.compileComponents();
    const fixture = TestBed.createComponent(FooterComponent);
    fixture.detectChanges();

    const switchers = fixture.debugElement.queryAll(By.directive(LanguageSwitcherStubComponent));
    expect(switchers.length).toBe(2);
    const [desktop, mobile] = switchers;
    expect(desktop.componentInstance.variant()).toBe('footer');
    expect(desktop.componentInstance.mobile()).toBeFalse();
    expect(desktop.nativeElement.parentElement.classList).toContain('footer-legal');
    expect(desktop.nativeElement.previousElementSibling.classList).toContain('footer-legal-row');
    expect(mobile.componentInstance.variant()).toBe('footer');
    expect(mobile.componentInstance.mobile()).toBeTrue();
    expect(mobile.nativeElement.classList).toContain('footer-language--mobile');
    expect(fixture.nativeElement.querySelector('.language-dropdown')).toBeNull();
  });
});
