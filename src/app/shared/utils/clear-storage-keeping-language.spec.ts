import { clearLocalStorageKeepingLanguage } from "./clear-storage-keeping-language";

describe("clearLocalStorageKeepingLanguage", () => {
  afterEach(() => localStorage.clear());

  it("borra la sesión y conserva el idioma del dispositivo", () => {
    localStorage.setItem("token", "abc");
    localStorage.setItem("userId", "7");
    localStorage.setItem("soyzen_explicit_language", "en");
    localStorage.setItem("weglot_selected_language", "en");

    clearLocalStorageKeepingLanguage();

    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("userId")).toBeNull();
    expect(localStorage.getItem("soyzen_explicit_language")).toBe("en");
    expect(localStorage.getItem("weglot_selected_language")).toBe("en");
  });

  it("no crea claves de idioma que no existían", () => {
    localStorage.setItem("token", "abc");

    clearLocalStorageKeepingLanguage();

    expect(localStorage.length).toBe(0);
  });
});
