import { FormControl } from "@angular/forms";
import {
  SUBSCRIBER_PHONE_LENGTH_MESSAGE,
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

  it("uses the same wording as the API", () => {
    const expectedMessage = "El número de teléfono debe tener 7 dígitos.";
    expect(SUBSCRIBER_PHONE_LENGTH_MESSAGE).toBe(expectedMessage);
  });
});
