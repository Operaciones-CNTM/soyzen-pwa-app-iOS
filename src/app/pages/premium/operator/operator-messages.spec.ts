import { getOperatorMessage } from "./operator-messages";

describe("getOperatorMessage", () => {
  it("returns the Spanish user data error", () => {
    const actualMessage = getOperatorMessage("userDataLoadError", "es");
    expect(actualMessage).toBe("No se pudieron cargar los datos del usuario.");
  });

  it("returns the English user data error", () => {
    const actualMessage = getOperatorMessage("userDataLoadError", "en");
    expect(actualMessage).toBe("We could not load your user data.");
  });

  it("returns the Spanish confirmation SMS error", () => {
    const actualMessage = getOperatorMessage("smsNotSent", "es");
    expect(actualMessage).toBe(
      "No se pudo enviar el SMS de confirmación. Intenta nuevamente.",
    );
  });

  it("returns the English confirmation SMS error", () => {
    const actualMessage = getOperatorMessage("smsNotSent", "en");
    expect(actualMessage).toBe(
      "We could not send the confirmation SMS. Please try again.",
    );
  });

  it("returns the Spanish generic error", () => {
    const actualMessage = getOperatorMessage("genericError", "es");
    expect(actualMessage).toBe("Ha ocurrido un error");
  });

  it("returns the English generic error", () => {
    const actualMessage = getOperatorMessage("genericError", "en");
    expect(actualMessage).toBe("Something went wrong");
  });

  it("uses the base language of a regional code, ignoring case", () => {
    const actualMessage = getOperatorMessage("genericError", "EN-us");
    expect(actualMessage).toBe("Something went wrong");
  });

  [null, undefined, "", "fr"].forEach((inputLanguage) => {
    it(`falls back to Spanish for ${inputLanguage}`, () => {
      const actualMessage = getOperatorMessage("genericError", inputLanguage);
      expect(actualMessage).toBe("Ha ocurrido un error");
    });
  });
});
