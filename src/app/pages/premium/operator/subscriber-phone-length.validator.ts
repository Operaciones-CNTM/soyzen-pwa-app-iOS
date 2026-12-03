import { AbstractControl, ValidationErrors } from "@angular/forms";

const SUBSCRIBER_PHONE_PATTERN = /^\d{7}$/;

/** Message shown under the phone field; same wording as the API. */
export const SUBSCRIBER_PHONE_LENGTH_MESSAGE =
  "El número de teléfono debe tener 7 dígitos.";

/**
 * Requires exactly seven digits in the subscriber part of the phone.
 * An empty value is left to the required validator.
 * @param control Form control holding the subscriber digits.
 * @returns `{ phoneLength: true }` when the value is not seven digits.
 */
export function subscriberPhoneLengthValidator(
  control: AbstractControl,
): ValidationErrors | null {
  const value: string = control.value ?? "";
  if (value === "") {
    return null;
  }
  return SUBSCRIBER_PHONE_PATTERN.test(String(value))
    ? null
    : { phoneLength: true };
}

/**
 * Tells whether the length message must be visible: the field has the length
 * error and the user already typed in it or left it. The disabled submit button
 * gives no other feedback, so waiting for a blur would leave the user guessing.
 * @param control Phone control, or null when the form has none.
 */
export function shouldShowPhoneLengthError(
  control: AbstractControl | null,
): boolean {
  if (!control || !control.hasError("phoneLength")) {
    return false;
  }
  return control.touched || control.dirty;
}
