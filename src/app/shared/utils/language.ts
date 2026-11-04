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
