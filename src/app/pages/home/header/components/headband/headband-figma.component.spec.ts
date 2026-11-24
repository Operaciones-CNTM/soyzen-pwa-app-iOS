import { NO_ERRORS_SCHEMA } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { of } from "rxjs";
import { HeadbandComponent } from "./headband.component";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { SubscriptionNavigationService } from "@shared/services/subscription-navigation.service";
import { UtilsService } from "@shared/utils/utils.service";

describe("HeadbandComponent variante Figma (contenido no disponible)", () => {
  let mobile: boolean;

  beforeEach(async () => {
    mobile = false;
    await TestBed.configureTestingModule({
      imports: [HeadbandComponent],
      providers: [
        { provide: TryAndBuyService, useValue: { tryAndBuy$: of({ active: true }) } },
        { provide: SubscriptionNavigationService, useValue: { navigateToSubscription: () => undefined } },
        { provide: UtilsService, useValue: { detectDevice: () => [mobile, false] } },
      ],
    }).overrideComponent(HeadbandComponent, {
      set: { schemas: [NO_ERRORS_SCHEMA] },
    });
    await TestBed.compileComponents();
  });

  function render(figma: boolean) {
    const fixture = TestBed.createComponent(HeadbandComponent);
    fixture.componentRef.setInput("figma", figma);
    fixture.detectChanges();
    const band = fixture.nativeElement.querySelector(".headband-header") as HTMLElement;
    const bandMobile = fixture.nativeElement.querySelector(".headband-header-mobile");
    return {
      fixture,
      band,
      style: getComputedStyle((bandMobile as HTMLElement) ?? band),
      hostClass: (fixture.nativeElement as HTMLElement).className,
    };
  }

  it("mantiene el cintillo actual en el resto de pantallas", () => {
    const { hostClass, style } = render(false);
    expect(hostClass).not.toContain("headband--figma");
    expect(style.height).toBe("44px");
    mobile = true;
    expect(render(false).style.height).toBe("30px");
  });

  it("usa 49 px en web y 89 en móvil sin área segura (Figma 2706:7581 / 2731:8159)", () => {
    const web = render(true);
    expect(web.hostClass).toContain("headband--figma");
    expect(web.style.height).toBe("49px");
    expect(web.style.backgroundImage).toContain("linear-gradient");

    mobile = true;
    const phone = render(true);
    expect(phone.style.height).toBe("89px");
    const label = getComputedStyle(phone.band.querySelector("p")!);
    expect(label.fontSize).toBe("15px");
    expect(label.fontWeight).toBe("500");
    // Figma móvil: sin flecha, texto centrado y en la zona baja de la banda.
    const bandStyle = getComputedStyle(phone.band);
    expect(label.textAlign).toBe("center");
    expect(bandStyle.justifyContent).toBe("center");
    expect(bandStyle.alignItems).toBe("flex-end");
    expect(bandStyle.paddingBottom).toBe("10px");
    expect(bandStyle.paddingLeft).toBe("16px");
    expect(getComputedStyle(phone.band.querySelector("svg")!).display).toBe("none");
  });

  it("descuenta el área segura del dispositivo sin bajar de 42 px", () => {
    mobile = true;
    const fixture = TestBed.createComponent(HeadbandComponent);
    fixture.componentRef.setInput("figma", true);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    host.style.setProperty("--app-safe-area-top", "47px");
    expect(getComputedStyle(host.querySelector(".headband-header-mobile")!).height).toBe("42px");
    host.style.setProperty("--app-safe-area-top", "20px");
    expect(getComputedStyle(host.querySelector(".headband-header-mobile")!).height).toBe("69px");
  });
});
