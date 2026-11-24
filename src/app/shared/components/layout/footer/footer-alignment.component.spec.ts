import { Component, NO_ERRORS_SCHEMA, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { of } from "rxjs";
import { FooterComponent } from "./footer.component";
import ContentUnavailableComponent from "../../../../pages/content-unavailable/content-unavailable.component";
import { ExplorarService } from "../../../../pages/explorar/services/explorar.service";
import { TryAndBuyService } from "@shared/services/try-and-buy.service";
import { UtilsService } from "@shared/utils/utils.service";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";

@Component({
  standalone: true,
  imports: [ContentUnavailableComponent, FooterComponent],
  template: `<app-content-unavailable /><app-footer [alignWithUnavailableContent]="align" />`,
  styles: [":host { display: block; --content-unavailable-gutter: 20px; }"],
})
class AlignmentHostComponent {
  align = true;
}

describe("HU144: bordes compartidos de tarjeta y footer", () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [AlignmentHostComponent],
      providers: [
        provideRouter([]),
        { provide: TryAndBuyService, useValue: { tryAndBuy$: of(null) } },
        { provide: UtilsService, useValue: { getDefaultTermsTitle: () => "" } },
        { provide: WeglotLanguageService, useValue: { init: () => undefined, contentLanguage: signal("es") } },
        { provide: ExplorarService, useValue: { isExplorarChromeUrl: () => false } },
      ],
    }).overrideComponent(FooterComponent, {
      set: { imports: [], schemas: [NO_ERRORS_SCHEMA] },
    });
    await TestBed.compileComponents();
  });

  for (const width of [320, 430, 767, 768, 769, 991, 992, 993, 1024, 1512, 1920]) {
    it(`alinea ambos bordes en un contenedor de ${width}px`, () => {
      const fixture = TestBed.createComponent(AlignmentHostComponent);
      const host = fixture.nativeElement as HTMLElement;
      host.style.width = `${width}px`;
      host.style.setProperty("--content-unavailable-width", width <= 767 ? "361px" : "960px");
      fixture.detectChanges();
      const card = host.querySelector(".content-unavailable__card")!.getBoundingClientRect();
      const footer = host.querySelector(".temp-footer")!.getBoundingClientRect();
      expect(Math.abs(card.left - footer.left)).toBeLessThan(0.5);
      expect(Math.abs(card.right - footer.right)).toBeLessThan(0.5);
      expect(footer.width).toBe(Math.min(width - 40, width <= 767 ? 361 : 960));
    });
  }

  it("al desactivar el opt-in restaura el footer existente", () => {
    const fixture = TestBed.createComponent(AlignmentHostComponent);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector(".temp-footer-shell--content-unavailable")).not.toBeNull();
    fixture.componentInstance.align = false;
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector(".temp-footer-shell--content-unavailable")).toBeNull();
  });
});
