import { CommonModule } from "@angular/common";
import { NO_ERRORS_SCHEMA, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { NavigationEnd, Router } from "@angular/router";
import { Subject } from "rxjs";
import HeaderComponent from "./header.component";
import { RoleService } from "../../../services/role.service";
import { ExplorarService } from "../../explorar/services/explorar.service";
import { UtilsService } from "@shared/utils/utils.service";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";
import { UserLanguageSyncService } from "@shared/services/user-language-sync.service";
import { LanguageSwitcherComponent } from "@shared/components/language-switcher/language-switcher.component";

describe("HU142 Perfil: logo e idioma sin captación", () => {
  const role = signal("register");
  const enabled = signal(true);
  const currentLanguage = signal("es");
  const selectLanguage = jasmine.createSpy("selectLanguage").and.resolveTo();
  let mobile: boolean;
  let events: Subject<NavigationEnd>;

  beforeEach(async () => {
    role.set("register");
    enabled.set(true);
    currentLanguage.set("es");
    mobile = false;
    events = new Subject<NavigationEnd>();
    selectLanguage.calls.reset();
    TestBed.configureTestingModule({
      imports: [HeaderComponent],
      providers: [
        { provide: Router, useValue: { url: "/profile", events } },
        { provide: RoleService, useValue: { roleSignal: role } },
        { provide: UtilsService, useValue: { detectDevice: () => [mobile, false] } },
        { provide: ExplorarService, useValue: {
          pageTitle: signal("Explorar"),
          isExplorarChromeUrl: (url: string) => url.startsWith("/explorar"),
        } },
        { provide: WeglotLanguageService, useValue: {
          init: () => undefined,
          isEnabled: enabled,
          currentLanguage,
          availableLanguages: signal(["es", "en"]),
          getLanguageLabel: (language: string) => language === "es" ? "Español" : "English",
        } },
        { provide: UserLanguageSyncService, useValue: { selectLanguage } },
      ],
    }).overrideComponent(HeaderComponent, {
      set: { imports: [CommonModule, LanguageSwitcherComponent], schemas: [NO_ERRORS_SCHEMA] },
    });
    await TestBed.compileComponents();
  });

  function render() {
    const fixture = TestBed.createComponent(HeaderComponent);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  for (const userRole of ["register", "subscribe"]) {
    for (const isMobile of [false, true]) {
      it(`${userRole}, móvil=${isMobile}: muestra logo e idioma y oculta el resto`, () => {
        role.set(userRole);
        mobile = isMobile;
        const { el } = render();
        expect(el.querySelector("header")?.classList).toContain("header--profile");
        expect(el.querySelector("app-headband, app-menu, app-menu-mobile, app-session-management")).toBeNull();
        const logo = el.querySelector("#logo") as HTMLImageElement;
        const language = el.querySelector("app-language-switcher") as HTMLElement;
        expect(logo.getAttribute("src")).toBe("/assets/images/logo-soyzen-profile-mobile.svg");
        expect(language.style.display).not.toBe("none");
        expect(language.classList).toContain("dropdown-end");
        expect(language.classList).toContain("profile-header-language");
        expect(language.classList.contains("mobile")).toBe(isMobile);
        expect(el.querySelector('button[aria-label="Cambiar idioma"]')).not.toBeNull();
      });
    }
  }

  it("el selector real se oculta cuando multilenguaje está deshabilitado", () => {
    const { fixture, el } = render();
    enabled.set(false);
    fixture.detectChanges();
    expect((el.querySelector("app-language-switcher") as HTMLElement).style.display).toBe("none");
    expect(el.querySelector("#logo")).not.toBeNull();
    enabled.set(true);
    fixture.detectChanges();
    expect((el.querySelector("app-language-switcher") as HTMLElement).style.display).not.toBe("none");
  });

  it("abre idiomas, indica el activo y delega el cambio a la persistencia existente", () => {
    const { fixture, el } = render();
    (el.querySelector('button[aria-label="Cambiar idioma"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector(".language-dropdown")?.classList).not.toContain("closed");
    expect(el.querySelector(".language-option.active")?.getAttribute("lang")).toBe("es");
    (el.querySelector('.language-option[lang="en"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(selectLanguage).toHaveBeenCalledOnceWith("en");
    expect(el.querySelector(".language-dropdown")?.classList).toContain("closed");
  });

  it("al salir de Perfil restaura el header anterior sin alterar Explorar", () => {
    const { fixture, el } = render();
    events.next(new NavigationEnd(1, "/home/post/123", "/home/post/123"));
    fixture.detectChanges();
    expect(el.querySelector(".header--profile")).toBeNull();
    expect(el.querySelector("app-menu, app-menu-mobile")).not.toBeNull();
    expect(el.querySelector("app-session-management")).not.toBeNull();
    expect(el.querySelector("#logo")?.getAttribute("src")).toBe("/assets/images/logozen.svg");
    events.next(new NavigationEnd(2, "/explorar", "/explorar"));
    fixture.detectChanges();
    expect(el.querySelector(".header--explorar")).not.toBeNull();
    expect(el.querySelector(".header-explorar-title")?.textContent?.trim()).toBe("Explorar");
    expect(el.querySelector("app-language-switcher")).not.toBeNull();
  });

  it("reconoce Perfil con slash final y parámetros", () => {
    const { fixture } = render();
    events.next(new NavigationEnd(1, "/profile/?tab=personal", "/profile/?tab=personal"));
    fixture.detectChanges();
    expect(fixture.componentInstance.isProfileHeader()).toBeTrue();
    expect(fixture.componentInstance.showHeadband()).toBeFalse();
  });

  it("reproduce las coordenadas web leídas de Figma a 1280px", () => {
    const { el } = render();
    el.style.display = "block";
    el.style.width = "1280px";
    el.style.setProperty("--app-safe-area-top", "0px");
    const header = el.querySelector("header") as HTMLElement;
    header.style.position = "relative";
    const origin = header.getBoundingClientRect();
    const logo = el.querySelector("#logo")!.getBoundingClientRect();
    const globe = el.querySelector("app-language-switcher")!.getBoundingClientRect();
    expect(logo.left - origin.left).toBe(51);
    expect(logo.top - origin.top).toBe(34);
    expect(logo.width).toBe(147);
    expect(logo.height).toBe(32);
    expect(globe.left - origin.left).toBe(1179);
    expect(globe.top - origin.top).toBe(25);
    expect(globe.width).toBe(50);
    expect(globe.height).toBe(50);
    // 12 px de respiro bajo el selector antes de que empiece el contenido.
    expect(origin.height).toBe(87);
    expect(Math.round(origin.height - (globe.top - origin.top) - globe.height)).toBe(12);

    const circle = el.querySelector(".language-switcher") as HTMLElement;
    const icon = circle.querySelector(".material-symbols-rounded") as HTMLElement;
    const circleStyle = getComputedStyle(circle);
    expect(circleStyle.backgroundColor).toBe("rgba(203, 202, 202, 0.17)");
    // Chrome ajusta bordes subpíxel al device pixel; el CSS declara 0.5px.
    expect(parseFloat(circleStyle.borderTopWidth)).toBeLessThanOrEqual(1);
    expect(circleStyle.borderTopColor).toBe("rgba(255, 255, 255, 0.7)");
    expect(circleStyle.borderTopLeftRadius).toBe("60px");
    expect(getComputedStyle(icon).fontSize).toBe("24px");
    expect(getComputedStyle(icon).color).toBe("rgb(0, 82, 74)");
  });

  it("reproduce las medidas móviles aportadas de Figma a 430px", () => {
    mobile = true;
    const { el } = render();
    el.style.display = "block";
    el.style.width = "430px";
    el.style.setProperty("--app-safe-area-top", "0px");
    const header = el.querySelector("header") as HTMLElement;
    header.style.position = "relative";
    const origin = header.getBoundingClientRect();
    const logo = el.querySelector("#logo")!.getBoundingClientRect();
    const globe = el.querySelector("app-language-switcher")!.getBoundingClientRect();
    expect(logo.left - origin.left).toBe(17);
    expect(origin.height).toBe(91);
    expect(logo.width).toBe(116);
    expect(logo.height).toBeCloseTo(25.34, 1);
    expect(logo.top - origin.top).toBeCloseTo((91 - 25.34) / 2, 1);
    expect(origin.right - globe.right).toBe(17);
    expect(globe.left - origin.left).toBe(381);
    expect(globe.top - origin.top).toBe(29.5);
    expect(globe.width).toBe(32);
    expect(globe.height).toBe(32);
    expect(globe.left).toBeGreaterThan(logo.right);

    const circle = el.querySelector(".language-switcher") as HTMLElement;
    const icon = circle.querySelector(".material-symbols-rounded") as HTMLElement;
    expect(parseFloat(getComputedStyle(circle).borderTopWidth)).toBeLessThanOrEqual(1);
    expect(getComputedStyle(circle).borderTopLeftRadius).toBe("38.4px");
    expect(getComputedStyle(icon).fontSize).toBe("15.36px");
  });
});
