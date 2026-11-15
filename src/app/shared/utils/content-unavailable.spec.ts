import { HttpErrorResponse } from "@angular/common/http";
import { Router } from "@angular/router";
import {
  CONTENT_UNAVAILABLE_IN_REGION,
  isContentUnavailableInRegion,
  showContentUnavailable,
} from "./content-unavailable";

describe("content-unavailable", () => {
  it("reconoce el 403 de contenido bloqueado en el país", () => {
    const error = new HttpErrorResponse({
      status: 403,
      error: { code: CONTENT_UNAVAILABLE_IN_REGION },
    });

    expect(isContentUnavailableInRegion(error)).toBeTrue();
  });

  it("no confunde un 404 ni otro 403 con un bloqueo por país", () => {
    const notFound = new HttpErrorResponse({ status: 404 });
    const forbidden = new HttpErrorResponse({ status: 403, error: { message: "x" } });

    expect(isContentUnavailableInRegion(notFound)).toBeFalse();
    expect(isContentUnavailableInRegion(forbidden)).toBeFalse();
    expect(isContentUnavailableInRegion(new Error("x"))).toBeFalse();
  });

  it("muestra la pantalla sin cambiar la URL del contenido", () => {
    const router = jasmine.createSpyObj<Router>("Router", ["navigate"]);
    router.navigate.and.resolveTo(true);

    void showContentUnavailable(router);

    expect(router.navigate).toHaveBeenCalledWith(
      ["/home", "contenido-no-disponible"],
      { skipLocationChange: true },
    );
  });
});
