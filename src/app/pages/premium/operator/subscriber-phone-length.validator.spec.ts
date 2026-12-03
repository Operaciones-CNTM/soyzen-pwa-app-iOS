import { FormControl } from "@angular/forms";
import {
  SUBSCRIBER_PHONE_LENGTH_MESSAGE,
  getSubscriberPhoneLengthMessage,
  shouldShowPhoneLengthError,
  subscriberPhoneLengthValidator,
} from "./subscriber-phone-length.validator";

describe("subscriberPhoneLengthValidator", () => {
  it("accepts exactly seven digits", () => {
    const inputControl = new FormControl("1234567");
    const actualErrors = subscriberPhoneLengthValidator(inputControl);
    expect(actualErrors).toBeNull();
  });

  it("rejects fewer than seven digits", () => {
    const inputControl = new FormControl("20718");
    const actualErrors = subscriberPhoneLengthValidator(inputControl);
    expect(actualErrors).toEqual({ phoneLength: true });
  });

  it("rejects more than seven digits", () => {
    const inputControl = new FormControl("12345678");
    const actualErrors = subscriberPhoneLengthValidator(inputControl);
    expect(actualErrors).toEqual({ phoneLength: true });
  });

  it("rejects non digit characters", () => {
    const inputControl = new FormControl("123456a");
    const actualErrors = subscriberPhoneLengthValidator(inputControl);
    expect(actualErrors).toEqual({ phoneLength: true });
  });

  [null, undefined, ""].forEach((inputValue: string | null | undefined) => {
    it(`leaves the empty value ${inputValue} to the required validator`, () => {
      const inputControl = new FormControl(inputValue);
      const actualErrors = subscriberPhoneLengthValidator(inputControl);
      expect(actualErrors).toBeNull();
    });
  });

  describe("shouldShowPhoneLengthError", () => {
    const buildControl = (inputValue: string): FormControl => {
      const control = new FormControl(inputValue, [
        subscriberPhoneLengthValidator,
      ]);
      return control;
    };

    it("stays hidden for a pristine untouched field", () => {
      const inputControl = buildControl("123");
      const actualVisible = shouldShowPhoneLengthError(inputControl);
      expect(actualVisible).toBeFalse();
    });

    it("shows once the user has typed", () => {
      const inputControl = buildControl("123");
      inputControl.markAsDirty();
      const actualVisible = shouldShowPhoneLengthError(inputControl);
      expect(actualVisible).toBeTrue();
    });

    it("shows once the field was touched", () => {
      const inputControl = buildControl("123");
      inputControl.markAsTouched();
      const actualVisible = shouldShowPhoneLengthError(inputControl);
      expect(actualVisible).toBeTrue();
    });

    it("stays hidden when the field has seven digits", () => {
      const inputControl = buildControl("1234567");
      inputControl.markAsDirty();
      const actualVisible = shouldShowPhoneLengthError(inputControl);
      expect(actualVisible).toBeFalse();
    });

    it("stays hidden for an empty dirty field, which is the required error", () => {
      const inputControl = buildControl("");
      inputControl.markAsDirty();
      const actualVisible = shouldShowPhoneLengthError(inputControl);
      expect(actualVisible).toBeFalse();
    });

    it("stays hidden when there is no control", () => {
      const actualVisible = shouldShowPhoneLengthError(null);
      expect(actualVisible).toBeFalse();
    });
  });

  describe("getSubscriberPhoneLengthMessage", () => {
    it("returns the Spanish wording for es", () => {
      const actualMessage = getSubscriberPhoneLengthMessage("es");
      expect(actualMessage).toBe("El número de teléfono debe tener 7 dígitos.");
    });

    it("returns the English wording for en", () => {
      const actualMessage = getSubscriberPhoneLengthMessage("en");
      expect(actualMessage).toBe("The phone number must have 7 digits.");
    });

    it("uses the base language of a regional code", () => {
      const actualMessage = getSubscriberPhoneLengthMessage("en-US");
      expect(actualMessage).toBe("The phone number must have 7 digits.");
    });

    it("is case insensitive", () => {
      const actualMessage = getSubscriberPhoneLengthMessage("EN");
      expect(actualMessage).toBe("The phone number must have 7 digits.");
    });

    [null, undefined, "", "fr"].forEach((inputLanguage) => {
      it(`falls back to Spanish for ${inputLanguage}`, () => {
        const actualMessage = getSubscriberPhoneLengthMessage(inputLanguage);
        expect(actualMessage).toBe(
          "El número de teléfono debe tener 7 dígitos.",
        );
      });
    });
  });

  it("uses the same wording as the API", () => {
    const expectedMessage = "El número de teléfono debe tener 7 dígitos.";
    expect(SUBSCRIBER_PHONE_LENGTH_MESSAGE).toBe(expectedMessage);
  });
});
