import { AbstractControl, ValidationErrors } from "@angular/forms";

const SUBSCRIBER_PHONE_PATTERN = /^\d{7}$/;

/** Message shown under the phone field; same wording as the API. */
export const SUBSCRIBER_PHONE_LENGTH_MESSAGE =
  "El número de teléfono debe tener 7 dígitos.";

/**
 * Wording per page language. Weglot did not translate this new text, which left
 * Spanish on an English page, so the message does not go through Weglot.
 */
const PHONE_LENGTH_MESSAGES: Readonly<Record<string, string>> = {
  es: SUBSCRIBER_PHONE_LENGTH_MESSAGE,
  en: "The phone number must have 7 digits.",
};

/**
 * Picks the phone length message for the page language.
 * @param language Language code, with or without region (`en`, `en-US`).
 * @returns The message in that language; Spanish when unknown or empty.
 */
export function getSubscriberPhoneLengthMessage(
  language: string | null | undefined,
): string {
  const baseLanguage = (language ?? "").split("-")[0].toLowerCase();
  return PHONE_LENGTH_MESSAGES[baseLanguage] ?? SUBSCRIBER_PHONE_LENGTH_MESSAGE;
}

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
