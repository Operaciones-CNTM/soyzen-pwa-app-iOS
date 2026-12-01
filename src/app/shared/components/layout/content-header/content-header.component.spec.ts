import { CommonModule } from "@angular/common";
import { NO_ERRORS_SCHEMA, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { BehaviorSubject } from "rxjs";
import { RoleService } from "../../../../services/role.service";
import { Roles } from "@shared/services/auth.service";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { SubscriptionNavigationService } from "@shared/services/subscription-navigation.service";
import { ContentHeaderComponent } from "./content-header.component";

describe("ContentHeaderComponent", () => {
  const role = signal<string | null>(Roles.GUEST);
  const config = new BehaviorSubject<{ active: boolean } | null>(null);
  const navigateToSubscription = jasmine.createSpy("navigateToSubscription");

  beforeEach(async () => {
    role.set(Roles.GUEST);
    config.next(null);
    navigateToSubscription.calls.reset();
    TestBed.configureTestingModule({
      imports: [ContentHeaderComponent],
      providers: [
        provideRouter([]),
        { provide: RoleService, useValue: { roleSignal: role } },
        { provide: TryAndBuyService, useValue: { tryAndBuy$: config.asObservable() } },
        { provide: SubscriptionNavigationService, useValue: { navigateToSubscription } },
      ],
    }).overrideComponent(ContentHeaderComponent, {
      set: { imports: [CommonModule], schemas: [NO_ERRORS_SCHEMA] },
    });
    await TestBed.compileComponents();
  });

  function render() {
    const fixture = TestBed.createComponent(ContentHeaderComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    return { fixture, element };
  }

  for (const currentRole of [Roles.GUEST, Roles.REGISTER, Roles.SUBSCRIBE]) {
    for (const active of [true, false]) {
      it(`${currentRole}, prueba gratis ${active}: conserva las acciones correctas`, () => {
        role.set(currentRole);
        config.next({ active });
        const { element } = render();
        const subscribed = currentRole === Roles.SUBSCRIBE;
        const cta = element.querySelector(".content-header__cta");

        expect(!!element.querySelector("app-headband")).toBe(!subscribed);
        expect(!!element.querySelector(".content-header__login")).toBe(currentRole === Roles.GUEST);
        expect(!!cta).toBe(!subscribed);
        if (!subscribed) expect(cta?.textContent?.trim()).toBe(active ? "Prueba gratis" : "Suscribirme");
        expect(!!element.querySelector("app-session-management")).toBe(subscribed);
        expect(element.querySelectorAll("app-language-switcher").length).toBe(1);
        expect(element.querySelector("app-menu, app-menu-mobile")).toBeNull();
        expect(element.querySelector("img")?.getAttribute("src")).toContain(subscribed ? "isotipo-soyzen" : "logo-soyzen-mobile");
      });
    }
  }

  it("actualiza rol y prueba gratuita sin recrear el header", () => {
    const { fixture, element } = render();
    expect(element.querySelector(".content-header__cta")?.textContent?.trim()).toBe("Suscribirme");
    config.next({ active: true });
    role.set(Roles.REGISTER);
    fixture.detectChanges();
    expect(element.querySelector(".content-header__cta")?.textContent?.trim()).toBe("Prueba gratis");
    expect(element.querySelector(".content-header__login")).toBeNull();
    role.set(Roles.SUBSCRIBE);
    fixture.detectChanges();
    expect(element.querySelector("app-headband, .content-header__cta")).toBeNull();
  });

  it("delega al servicio de navegación a suscripción compartido con Home", () => {
    const { element } = render();
    (element.querySelector(".content-header__cta") as HTMLButtonElement).click();
    expect(navigateToSubscription).toHaveBeenCalledTimes(1);
  });

  it("un rol aún no cargado se trata como invitado", () => {
    role.set(null);
    expect(render().element.querySelector(".content-header__login")).not.toBeNull();
  });

  it("usa el mismo breakpoint de CSS para móvil y escritorio", () => {
    const { fixture } = render();
    const width = spyOnProperty(window, "innerWidth", "get").and.returnValue(768);
    fixture.componentInstance.onResize();
    expect(fixture.componentInstance.isMobile()).toBeTrue();
    width.and.returnValue(769);
    fixture.componentInstance.onResize();
    expect(fixture.componentInstance.isMobile()).toBeFalse();
    width.and.returnValue(320);
    fixture.componentInstance.onResize();
    expect(fixture.componentInstance.isMobile()).toBeTrue();
  });

  it("reserva el tono crema del header para móvil y no crea una banda en web", () => {
    const { element } = render();
    const background = getComputedStyle(element.querySelector(".content-header")!).backgroundColor;
    expect(background).toBe(
      window.matchMedia("(max-width: 768px)").matches ? "rgb(245, 239, 228)" : "rgba(0, 0, 0, 0)",
    );
  });

  it("usa la fila web de 50px, logo a 40 y globo a 46 del borde", () => {
    const { fixture, element } = render();
    const host = fixture.nativeElement as HTMLElement;
    host.style.display = "block";
    host.style.width = "1512px";
    const nav = element.querySelector(".content-header__nav") as HTMLElement;
    const style = getComputedStyle(nav);
    const logo = element.querySelector(".content-header__logo")!.getBoundingClientRect();
    const globe = element.querySelector(".content-header__language")!.getBoundingClientRect();

    expect(style.minHeight).toBe("50px");
    expect(style.paddingTop).toBe("29px");
    expect(Math.round(logo.left)).toBe(40);
    expect(Math.round(1512 - globe.right)).toBe(46);
    expect(getComputedStyle(element.querySelector(".content-header__login")!).color).toBe("rgb(0, 0, 0)");
    expect(getComputedStyle(element.querySelector(".content-header__cta")!).height).toBe("39.5px");
  });
});
