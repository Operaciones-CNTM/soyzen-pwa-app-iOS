import { HttpErrorResponse } from "@angular/common/http";
import { Router } from "@angular/router";
import { Post, PostMediaType } from "@interfaces/post";
import {
  CONTENT_UNAVAILABLE_IN_REGION,
  isContentUnavailableInRegion,
  isMediaUnavailableInLanguage,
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

  it("muestra la variante de idioma sin cambiar la URL", () => {
    const router = jasmine.createSpyObj<Router>("Router", ["navigate"]);
    router.navigate.and.resolveTo(true);

    void showContentUnavailable(router, "language");

    expect(router.navigate).toHaveBeenCalledWith(
      ["/home", "contenido-no-disponible", "idioma"],
      { skipLocationChange: true },
    );
  });

  describe("isMediaUnavailableInLanguage", () => {
    const media = (name: PostMediaType, resolvedLanguage: string | null | undefined) =>
      ({ postType: { id: 1, name }, resolvedLanguage }) as Pick<Post, "postType" | "resolvedLanguage">;

    it("un video o audio servido en otro idioma no está disponible", () => {
      expect(isMediaUnavailableInLanguage(media(PostMediaType.video, "es"), "en", true)).toBeTrue();
      expect(isMediaUnavailableInLanguage(media(PostMediaType.audio, "es"), "en-US", true)).toBeTrue();
    });

    it("en el mismo idioma sí está disponible", () => {
      expect(isMediaUnavailableInLanguage(media(PostMediaType.video, "en"), "en-US", true)).toBeFalse();
    });

    it("un blog nunca cuenta: Weglot traduce el texto", () => {
      expect(isMediaUnavailableInLanguage(media(PostMediaType.blog, "es"), "en", true)).toBeFalse();
    });

    it("con el multilenguaje apagado o sin idioma servido no decide nada", () => {
      expect(isMediaUnavailableInLanguage(media(PostMediaType.video, "es"), "en", false)).toBeFalse();
      expect(isMediaUnavailableInLanguage(media(PostMediaType.video, null), "en", true)).toBeFalse();
      expect(isMediaUnavailableInLanguage(null, "en", true)).toBeFalse();
    });
  });
});
