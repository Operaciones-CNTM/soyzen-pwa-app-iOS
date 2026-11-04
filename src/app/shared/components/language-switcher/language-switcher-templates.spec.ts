import { CommonModule } from '@angular/common';
import { Component, NO_ERRORS_SCHEMA, Type, input, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { EMPTY } from 'rxjs';
import HeaderComponent from '../../../pages/home/header/header.component';
import { PaywallHeaderComponent } from '../../../pages/paywall/components/paywall-header/paywall-header.component';
import { PaywallPaymentMobileComponent } from '../../../pages/paywall-payment-mobile/paywall-payment-mobile.component';
import { ExplorarService } from '../../../pages/explorar/services/explorar.service';
import { RoleService } from '../../../services/role.service';
import { ModalService } from '@shared/services/modal.service';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { UtilsService } from '@shared/utils/utils.service';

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
