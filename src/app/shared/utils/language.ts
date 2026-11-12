/**
 * Idiomas que ofrece el producto. La configuración de Weglot y la API pueden
 * incluir otros (p. ej. rumano o portugués) que la interfaz no muestra.
 */
export const SUPPORTED_LANGUAGES: ReadonlySet<string> = new Set(['es', 'en']);

/** `EN_us` → `en-us`; `null` si no es un código de idioma válido. */
export function normalizeLanguageCode(code: unknown): string | null {
  if (typeof code !== 'string') return null;
  const normalized = code.trim().replace('_', '-').toLowerCase();
  return /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/.test(normalized) ? normalized : null;
}

/** Código normalizado si su base es un idioma que ofrece el producto; si no, `null`. */
export function toSupportedLanguageCode(code: unknown): string | null {
  const normalized = normalizeLanguageCode(code);
  if (!normalized || !SUPPORTED_LANGUAGES.has(normalized.split('-')[0])) return null;
  return normalized;
}

/**
 * Compara la base primaria BCP-47 de dos códigos de idioma de forma insensible a mayúsculas.
 * Retorna false si alguno es null, undefined o cadena vacía.
 */
export function sameBaseLanguage(
  a: string | null | undefined,
  b: string | null | undefined
): boolean {
  if (!a || !b) {
    return false;
  }
  const trimmedA = a.trim();
  const trimmedB = b.trim();
  if (!trimmedA || !trimmedB) {
    return false;
  }
  const subtagA = trimmedA.split(/[-_]/)[0]?.toLowerCase();
  const subtagB = trimmedB.split(/[-_]/)[0]?.toLowerCase();
  if (!subtagA || !subtagB) {
    return false;
  }
  return subtagA === subtagB;
}
