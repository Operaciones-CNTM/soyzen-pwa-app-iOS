import { LANGUAGE_STORAGE_KEYS } from "@shared/services/weglot-language.service";

/**
 * Borra todo el localStorage (sesión, onboarding, etc.) pero conserva el idioma
 * del dispositivo: se mantiene entre sesiones y al cambiar de usuario.
 */
export function clearLocalStorageKeepingLanguage(): void {
  const kept = LANGUAGE_STORAGE_KEYS.map(
    (key) => [key, localStorage.getItem(key)] as const
  );
  localStorage.clear();
  for (const [key, value] of kept) {
    if (value !== null) localStorage.setItem(key, value);
  }
}
