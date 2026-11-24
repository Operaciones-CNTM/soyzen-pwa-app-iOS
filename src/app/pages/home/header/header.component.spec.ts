import { CommonModule } from '@angular/common';
import { NO_ERRORS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { EMPTY, of } from 'rxjs';
import HeaderComponent from './header.component';
import { ExplorarService } from '../../explorar/services/explorar.service';
import { RoleService } from '../../../services/role.service';
import { WeglotLanguageService } from '@shared/services/weglot-language.service';
import { UtilsService } from '@shared/utils/utils.service';
import { TryAndBuyService } from '@shared/services/try-and-buy.service';
import { SubscriptionNavigationService } from '@shared/services/subscription-navigation.service';

describe('HeaderComponent Explorar title', () => {
  const pageTitle = signal('Explorar');

  beforeEach(async () => {
    pageTitle.set('Explorar');
    TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        { provide: Router, useValue: { events: EMPTY, url: '/explorar' } },
        { provide: UtilsService, useValue: { detectDevice: () => [false, false] } },
        { provide: WeglotLanguageService, useValue: { init: () => undefined } },
        { provide: RoleService, useValue: { roleSignal: signal('guest') } },
        { provide: ExplorarService, useValue: { pageTitle, isExplorarChromeUrl: () => true } },
        { provide: TryAndBuyService, useValue: { tryAndBuy$: of({ active: true }) } },
        { provide: SubscriptionNavigationService, useValue: { navigateToSubscription: () => undefined } },
      ],
    }).overrideComponent(HeaderComponent, {
      set: { imports: [CommonModule], schemas: [NO_ERRORS_SCHEMA] },
    });
    await TestBed.compileComponents();
  });

  const renderTitle = () => {
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    const title = () => fixture.nativeElement.querySelector('.header-explorar-title') as HTMLElement;
    return { fixture, title };
  };

  it('leaves the title translatable by Weglot', () => {
    const { title } = renderTitle();

    expect(title().textContent?.trim()).toBe('Explorar');
    expect(title().hasAttribute('data-wg-notranslate')).toBeFalse();
    expect(title().classList.contains('notranslate')).toBeFalse();
  });

  // Weglot reemplaza el texto del nodo al traducir: si Angular solo cambiara
  // ese texto, quedaría el título anterior traducido. Un elemento nuevo por
  // título hace que Weglot lo vea y lo traduzca.
  it('renders a new element when the title changes', () => {
    const { fixture, title } = renderTitle();
    const first = title();

    pageTitle.set('Meditación');
    fixture.detectChanges();

    expect(title()).not.toBe(first);
    expect(title().textContent?.trim()).toBe('Meditación');
  });
});

describe('HeaderComponent Figma nav (INC-7509)', () => {
  const role = signal('guest');
  const tryAndBuy = { active: true };
  const navigateToSubscription = jasmine.createSpy('navigateToSubscription');

  const render = (url: string, isMobile = false) => {
    TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        { provide: Router, useValue: { events: EMPTY, url } },
        { provide: UtilsService, useValue: { detectDevice: () => [isMobile, false] } },
        { provide: WeglotLanguageService, useValue: { init: () => undefined } },
        { provide: RoleService, useValue: { roleSignal: role } },
        {
          provide: ExplorarService,
          useValue: { pageTitle: signal('Explorar'), isExplorarChromeUrl: (u: string) => u.startsWith('/explorar') },
        },
        { provide: TryAndBuyService, useValue: { tryAndBuy$: of(tryAndBuy) } },
        { provide: SubscriptionNavigationService, useValue: { navigateToSubscription } },
      ],
    }).overrideComponent(HeaderComponent, {
      set: { imports: [CommonModule], schemas: [NO_ERRORS_SCHEMA] },
    });
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, text: () => el.textContent?.replace(/\s+/g, ' ').trim() ?? '' };
  };

  beforeEach(() => {
    role.set('guest');
    tryAndBuy.active = true;
    navigateToSubscription.calls.reset();
  });

  it('shows logo, Ingresar, Prueba gratis and the globe for guests, without menu or user icon', () => {
    const { el, text } = render('/home/contenido-no-disponible');

    expect(el.querySelector('.figma-nav__logo')).not.toBeNull();
    expect(el.querySelector('.figma-nav__login')?.textContent?.trim()).toBe('Ingresar');
    expect(el.querySelector('.figma-nav__cta')?.textContent?.trim()).toBe('Prueba gratis');
    expect(el.querySelector('app-language-switcher.figma-nav__language')).not.toBeNull();
    expect(el.querySelector('app-menu, app-menu-mobile, app-session-management')).toBeNull();
    expect(text()).toContain('Prueba gratis');
  });

  it('hides Ingresar for registered users and keeps the CTA', () => {
    role.set('register');
    const { el } = render('/home/contenido-no-disponible', true);

    expect(el.querySelector('.figma-nav__login')).toBeNull();
    expect(el.querySelector('.figma-nav__cta')).not.toBeNull();
    expect(el.querySelector('app-menu-mobile, app-session-management')).toBeNull();
  });

  it('says Suscribirme when Try and Buy is off and opens the subscription flow', () => {
    tryAndBuy.active = false;
    const { el } = render('/home/contenido-no-disponible');
    const cta = el.querySelector('.figma-nav__cta') as HTMLButtonElement;

    expect(cta.textContent?.trim()).toBe('Suscribirme');
    cta.click();
    expect(navigateToSubscription).toHaveBeenCalled();
  });

  it('keeps the previous header for subscribers', () => {
    role.set('subscribe');
    const { el } = render('/home/contenido-no-disponible');

    expect(el.querySelector('.figma-nav__logo')).toBeNull();
    expect(el.querySelector('app-session-management')).not.toBeNull();
  });

  it('keeps the Explorar header unchanged', () => {
    const { el } = render('/explorar');

    expect(el.querySelector('.figma-nav__logo')).toBeNull();
    expect(el.querySelector('.header-explorar-title')).not.toBeNull();
  });
});
