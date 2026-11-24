import { NO_ERRORS_SCHEMA, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { ActivatedRoute, NavigationEnd, provideRouter, Router } from "@angular/router";
import { Subject } from "rxjs";
import { RoleService } from "../../../../services/role.service";
import { ExplorarService } from "../../../../pages/explorar/services/explorar.service";
import BaseLayoutComponent from "./base_layout.component";

describe("BaseLayoutComponent header acotado a HU144", () => {
  let events: Subject<NavigationEnd>;
  const role = signal("guest");

  beforeEach(async () => {
    role.set("guest");
    events = new Subject<NavigationEnd>();
    TestBed.configureTestingModule({
      imports: [BaseLayoutComponent],
      providers: [
        provideRouter([]),
        { provide: Router, useValue: { url: "/home", events } },
        { provide: ActivatedRoute, useValue: { params: new Subject(), firstChild: null } },
        { provide: RoleService, useValue: { roleSignal: role, isSubscriber: false } },
        { provide: ExplorarService, useValue: { isExplorarChromeUrl: () => false } },
      ],
    }).overrideComponent(BaseLayoutComponent, {
      set: { imports: [], schemas: [NO_ERRORS_SCHEMA] },
    });
    await TestBed.compileComponents();
  });

  function render(path: string) {
    const fixture = TestBed.createComponent(BaseLayoutComponent);
    events.next(new NavigationEnd(1, path, path));
    fixture.detectChanges();
    return fixture;
  }

  for (const path of [
    "/home/contenido-no-disponible",
    "/home/contenido-no-disponible/idioma",
    "/home/contenido-no-disponible/?test=1",
  ]) {
    it(`activa el header acotado en ${path}`, () => {
      const fixture = render(path);
      expect(fixture.nativeElement.querySelector("app-content-header")).not.toBeNull();
      expect(fixture.nativeElement.querySelector("app-header")).toBeNull();
    });
  }

  for (const path of ["/home/post/123", "/recursos", "/programa/test", "/profile", "/explorar"]) {
    it(`no sustituye el header existente en ${path}`, () => {
      const fixture = render(path);
      expect(fixture.nativeElement.querySelector("app-content-header")).toBeNull();
      expect(fixture.nativeElement.querySelector("app-header")).not.toBeNull();
    });
  }

  it("mantiene ambos Home sin montar el header nuevo", () => {
    const fixture = render("/home");
    expect(fixture.nativeElement.querySelector("app-content-header, app-header")).toBeNull();
    role.set("subscribe");
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector("app-content-header, app-header")).toBeNull();
  });

  it("usa la URL interna del router y restaura el header al salir del bloqueo", () => {
    const fixture = render("/home/post/123");
    const visibleUrl = window.location.href;
    events.next(new NavigationEnd(2, "/home/contenido-no-disponible", "/home/contenido-no-disponible"));
    fixture.detectChanges();
    expect(window.location.href).toBe(visibleUrl);
    expect(fixture.nativeElement.querySelector("app-content-header")).not.toBeNull();
    events.next(new NavigationEnd(3, "/recursos", "/recursos"));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector("app-content-header")).toBeNull();
    expect(fixture.nativeElement.querySelector("app-header")).not.toBeNull();
  });
});
