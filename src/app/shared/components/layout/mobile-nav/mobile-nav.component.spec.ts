import { TestBed } from "@angular/core/testing";
import { NavigationEnd, Router } from "@angular/router";
import { Subject } from "rxjs";
import { AuthService } from "@shared/services/auth.service";
import { ExplorarService } from "../../../../pages/explorar/services/explorar.service";
import { MobileNavComponent } from "./mobile-nav.component";

describe("MobileNavComponent en Contenido no disponible", () => {
  for (const path of ["/home/contenido-no-disponible", "/home/contenido-no-disponible/idioma"]) {
    it(`mantiene navegación visible sin selección en ${path}`, () => {
      TestBed.configureTestingModule({
        imports: [MobileNavComponent],
        providers: [
          { provide: Router, useValue: { url: path, events: new Subject<NavigationEnd>(), navigate: jasmine.createSpy("navigate") } },
          { provide: AuthService, useValue: { isGuest: () => true } },
          { provide: ExplorarService, useValue: { isExplorarChromeUrl: () => false } },
        ],
      });
      const fixture = TestBed.createComponent(MobileNavComponent);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll(".mobile-nav__btn").length).toBe(3);
      expect(fixture.nativeElement.querySelector(".mobile-nav__btn--active")).toBeNull();
    });
  }
});
