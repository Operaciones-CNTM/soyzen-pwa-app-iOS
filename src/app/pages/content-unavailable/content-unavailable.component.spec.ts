import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";
import ContentUnavailableComponent from "./content-unavailable.component";

describe("ContentUnavailableComponent", () => {
  let router: jasmine.SpyObj<Router>;
  const contentLanguage = signal("es");

  beforeEach(async () => {
    contentLanguage.set("es");
    router = jasmine.createSpyObj<Router>("Router", ["navigate"]);
    router.navigate.and.resolveTo(true);
    await TestBed.configureTestingModule({
      imports: [ContentUnavailableComponent],
      providers: [
        { provide: Router, useValue: router },
        { provide: WeglotLanguageService, useValue: { contentLanguage } },
      ],
    }).compileComponents();
  });

  function render(reason?: "region" | "language"): HTMLElement {
    const fixture = TestBed.createComponent(ContentUnavailableComponent);
    if (reason) fixture.componentRef.setInput("reason", reason);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it("muestra el mensaje y el CTA del diseño", () => {
    const element = render();

    expect(element.querySelector("h1")?.textContent).toContain(
      "Este contenido no está disponible en tu región.",
    );
    expect(element.textContent).toContain(
      "Haz una pausa y descubre lo que tenemos disponible para ti.",
    );
    expect(element.querySelector("button")?.textContent?.trim()).toBe("Ir al inicio");
  });

  it("el CTA no pasa por Weglot y se muestra en el idioma elegido", () => {
    contentLanguage.set("en-US");

    const button = render().querySelector("button")!;

    expect(button.textContent?.trim()).toBe("Go to Home");
    expect(button.classList).toContain("notranslate");
  });

  it("sin versión en el idioma muestra su título en español, sin pasar por Weglot", () => {
    const title = render("language").querySelector("h1")!;

    expect(title.textContent?.trim()).toBe("Este contenido no está disponible en tu idioma.");
    expect(title.classList).toContain("notranslate");
  });

  it("sin versión en el idioma muestra su título en inglés", () => {
    contentLanguage.set("en");

    const element = render("language");

    expect(element.querySelector("h1")?.textContent?.trim()).toBe(
      "This content is not available in your language.",
    );
    expect(element.querySelector("button")?.textContent?.trim()).toBe("Go to Home");
  });

  it("el CTA lleva al Home", () => {
    render().querySelector("button")!.click();

    expect(router.navigate).toHaveBeenCalledWith(["/home"]);
  });
});
