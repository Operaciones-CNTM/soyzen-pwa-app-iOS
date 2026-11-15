import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import ContentUnavailableComponent from "./content-unavailable.component";

describe("ContentUnavailableComponent", () => {
  let router: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    router = jasmine.createSpyObj<Router>("Router", ["navigate"]);
    router.navigate.and.resolveTo(true);
    await TestBed.configureTestingModule({
      imports: [ContentUnavailableComponent],
      providers: [{ provide: Router, useValue: router }],
    }).compileComponents();
  });

  it("muestra el mensaje y el CTA del diseño", () => {
    const fixture = TestBed.createComponent(ContentUnavailableComponent);
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;

    expect(element.querySelector("h1")?.textContent).toContain(
      "Este contenido no está disponible en tu región.",
    );
    expect(element.textContent).toContain(
      "Haz una pausa y descubre lo que tenemos disponible para ti.",
    );
    expect(element.querySelector("button")?.textContent?.trim()).toBe("Ir al inicio");
  });

  it("el CTA lleva al Home", () => {
    const fixture = TestBed.createComponent(ContentUnavailableComponent);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector("button")!.click();

    expect(router.navigate).toHaveBeenCalledWith(["/home"]);
  });
});
