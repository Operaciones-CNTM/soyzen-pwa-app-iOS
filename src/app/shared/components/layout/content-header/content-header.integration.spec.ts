import { Component, NO_ERRORS_SCHEMA, signal } from "@angular/core";
import { TestBed, fakeAsync, tick } from "@angular/core/testing";
import { Location } from "@angular/common";
import { OverlayContainer } from "@angular/cdk/overlay";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { provideRouter, Router, RouterLink, RouterOutlet } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { of } from "rxjs";
import { RoleService } from "../../../../services/role.service";
import { AuthService, Roles } from "@shared/services/auth.service";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { SubscriptionNavigationService } from "@shared/services/subscription-navigation.service";
import { ModalService } from "@shared/services/modal.service";
import { UtilsService } from "@shared/utils/utils.service";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";
import { showContentUnavailable } from "@shared/utils/content-unavailable";
import { ExplorarService } from "../../../../pages/explorar/services/explorar.service";
import { SessionManagementComponent } from "../../../../pages/home/header/components/session-management/session-management.component";
import BaseLayoutComponent from "../base_layout/base_layout.component";
import { FooterComponent } from "../footer/footer.component";
import { ContentHeaderComponent } from "./content-header.component";

@Component({ standalone: true, template: "" })
class EmptyPageComponent {}

describe("HU144: navegación real con URL de contenido retenida", () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{
          path: "home",
          component: BaseLayoutComponent,
          children: [
            { path: "post/:id", component: EmptyPageComponent },
            { path: "contenido-no-disponible", component: EmptyPageComponent },
            { path: "contenido-no-disponible/idioma", component: EmptyPageComponent },
            { path: "", component: EmptyPageComponent },
          ],
        }]),
        { provide: RoleService, useValue: { roleSignal: signal(Roles.GUEST), isSubscriber: false } },
        { provide: ExplorarService, useValue: { isExplorarChromeUrl: () => false } },
        { provide: TryAndBuyService, useValue: { tryAndBuy$: of(null) } },
        { provide: UtilsService, useValue: { getDefaultTermsTitle: () => "" } },
        { provide: WeglotLanguageService, useValue: { init: () => undefined } },
      ],
    }).overrideComponent(BaseLayoutComponent, {
      set: { imports: [RouterOutlet, FooterComponent], schemas: [NO_ERRORS_SCHEMA] },
    }).overrideComponent(FooterComponent, {
      set: { imports: [], schemas: [NO_ERRORS_SCHEMA] },
    });
    await TestBed.compileComponents();
  });

  for (const reason of ["region", "language"] as const) {
    it(`${reason}: sustituye el header sin cambiar la URL visible y restaura Home`, async () => {
      const harness = await RouterTestingHarness.create("/home/post/123");
      const router = TestBed.inject(Router);
      const location = TestBed.inject(Location);
      expect(harness.routeNativeElement?.querySelector("app-header")).not.toBeNull();
      expect(harness.routeNativeElement?.querySelector(".temp-footer-shell--content-unavailable")).toBeNull();
      await showContentUnavailable(router, reason);
      harness.detectChanges();
      expect(location.path()).toBe("/home/post/123");
      expect(router.url).toBe(reason === "region" ? "/home/contenido-no-disponible" : "/home/contenido-no-disponible/idioma");
      expect(harness.routeNativeElement?.querySelector("app-content-header")).not.toBeNull();
      expect(harness.routeNativeElement?.querySelector("app-header")).toBeNull();
      expect(harness.routeNativeElement?.querySelector(".temp-footer-shell--content-unavailable")).not.toBeNull();
      await harness.navigateByUrl("/home");
      expect(harness.routeNativeElement?.querySelector("app-content-header")).toBeNull();
      expect(harness.routeNativeElement?.querySelector("app-headband")).not.toBeNull();
      expect(location.path()).toBe("/home");
      expect(harness.routeNativeElement?.querySelector(".temp-footer-shell--content-unavailable")).toBeNull();
    });
  }
});

describe("HU144: menú de sesión real del suscrito", () => {
  const logout = jasmine.createSpy("logout");
  const openManageSubscriptionModal = jasmine.createSpy("openManageSubscriptionModal");

  beforeEach(async () => {
    logout.calls.reset();
    openManageSubscriptionModal.calls.reset();
    TestBed.configureTestingModule({
      imports: [ContentHeaderComponent],
      providers: [
        provideRouter([{ path: "profile", component: EmptyPageComponent }]),
        provideNoopAnimations(),
        { provide: RoleService, useValue: { roleSignal: signal(Roles.SUBSCRIBE) } },
        { provide: TryAndBuyService, useValue: { tryAndBuy$: of({ active: true }) } },
        { provide: SubscriptionNavigationService, useValue: { navigateToSubscription: () => undefined } },
        { provide: AuthService, useValue: { authData: signal({ role: Roles.SUBSCRIBE, userAuth: null }), logout } },
        { provide: ModalService, useValue: { openManageSubscriptionModal } },
        { provide: UtilsService, useValue: { detectDevice: () => [true, false] } },
        { provide: WeglotLanguageService, useValue: { currentLanguage: signal("es") } },
      ],
    }).overrideComponent(ContentHeaderComponent, {
      // Sesión y RouterLink reales; idiomas/cintillo no intervienen en este flujo.
      set: { imports: [RouterLink, SessionManagementComponent], schemas: [NO_ERRORS_SCHEMA] },
    });
    await TestBed.compileComponents();
  });

  it("conserva Mi suscripción, Mi perfil y Cerrar sesión sin mostrar captación", fakeAsync(() => {
    const fixture = TestBed.createComponent(ContentHeaderComponent);
    fixture.detectChanges();
    const overlay = TestBed.inject(OverlayContainer).getContainerElement();
    const open = () => {
      fixture.nativeElement.querySelector(".btn-user-menu").click();
      fixture.detectChanges();
      tick();
    };
    const button = (label: string) =>
      Array.from(overlay.querySelectorAll<HTMLButtonElement>("button"))
        .find(el => el.textContent?.trim() === label)!;

    expect(fixture.nativeElement.querySelector(".content-header__cta, app-headband")).toBeNull();
    expect(fixture.nativeElement.querySelector("a.content-header__logo").getAttribute("href")).toBe("/home");
    open();
    expect(button("Mi perfil")).toBeDefined();
    expect(button("Cerrar sesión")).toBeDefined();
    button("Mi suscripción").click();
    tick();
    expect(openManageSubscriptionModal).toHaveBeenCalledTimes(1);
    open();
    button("Mi perfil").click();
    tick();
    expect(TestBed.inject(Router).url).toBe("/profile");
    open();
    button("Cerrar sesión").click();
    tick();
    expect(logout).toHaveBeenCalledTimes(1);
    fixture.destroy();
    tick();
  }));
});
