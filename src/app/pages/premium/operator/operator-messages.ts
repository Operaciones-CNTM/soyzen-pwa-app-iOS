/** Own error texts of the operator form, by key. */
export type OperatorMessageKey =
  "userDataLoadError" | "smsNotSent" | "genericError";

const DEFAULT_LANGUAGE = "es";

/**
 * Texts per page language. They do not go through Weglot: a text that appears
 * after an interaction can stay in Spanish on an English page.
 */
const OPERATOR_MESSAGES: Readonly<
  Record<string, Readonly<Record<OperatorMessageKey, string>>>
> = {
  es: {
    userDataLoadError: "No se pudieron cargar los datos del usuario.",
    smsNotSent: "No se pudo enviar el SMS de confirmación. Intenta nuevamente.",
    genericError: "Ha ocurrido un error",
  },
  en: {
    userDataLoadError: "We could not load your user data.",
    smsNotSent: "We could not send the confirmation SMS. Please try again.",
    genericError: "Something went wrong",
  },
};

/**
 * Picks an operator form message for the page language.
 * @param key Which message.
 * @param language Language code, with or without region (`en`, `en-US`).
 * @returns The message in that language; Spanish when unknown or empty.
 */
export function getOperatorMessage(
  key: OperatorMessageKey,
  language: string | null | undefined,
): string {
  const baseLanguage = (language ?? "").split("-")[0].toLowerCase();
  const messages =
    OPERATOR_MESSAGES[baseLanguage] ?? OPERATOR_MESSAGES[DEFAULT_LANGUAGE];
  return messages[key];
}
