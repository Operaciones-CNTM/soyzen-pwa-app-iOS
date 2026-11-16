import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { environment } from "../../../environments/environment";
import { UserAuth } from "../interfaces/user-request.interface";
import { sameBaseLanguage, toSupportedLanguageCode } from "../utils/language";
import { WeglotLanguageService } from "./weglot-language.service";

/**
 * Sincroniza el idioma de la página con el guardado en la cuenta
 * (`preferredLanguage`). No depende de AuthService a propósito: AuthService
 * lo usa y crearía un ciclo; la sesión se lee del almacenamiento.
 */
@Injectable({
  providedIn: "root",
})
export class UserLanguageSyncService {
  private readonly http = inject(HttpClient);
  private readonly languageService = inject(WeglotLanguageService);
  private readonly urlApi = environment.apiUrl;
  /** Espera máxima por el guardado antes de cambiar de idioma (que recarga). */
  readonly SAVE_BEFORE_SWITCH_TIMEOUT_MS = 1500;
  /**
   * Última combinación sesión/usuario/idioma de la cuenta/idioma de la página
   * ya atendida. Incluye el token: cerrar sesión no recarga, y un nuevo inicio
   * de sesión (aunque repita usuario e idiomas) debe volver a evaluarse.
   */
  private lastSyncKey: string | null = null;

  /**
   * Al iniciar sesión o refrescar el usuario: con un idioma guardado distinto
   * al de la página, la página pasa a ese idioma (recarga una vez; después
   * coinciden). Sin idioma guardado, se guarda el de la página.
   */
  syncFromUser(
    user: Pick<UserAuth, "id" | "preferredLanguage"> | null | undefined
  ): void {
    // Sin el campo, la API todavía no expone el idioma de la cuenta.
    if (!user?.id || user.preferredLanguage === undefined) return;
    const userId = Number(user.id);
    const preferredLanguage = user.preferredLanguage;
    void this.languageService.languageResolved.then(() =>
      this.applyUserLanguage(userId, preferredLanguage)
    );
  }

  /**
   * Elección en un selector: con sesión iniciada se guarda en la cuenta antes
   * de cambiar, porque el cambio recarga la página y cortaría la petición.
   * Un fallo o una demora del guardado no impiden el cambio.
   */
  async selectLanguage(language: string): Promise<void> {
    const userId = this.getLoggedInUserId();
    const supported = toSupportedLanguageCode(language);
    if (userId !== null && supported && this.languageService.isEnabled()) {
      const save = this.saveLanguage(userId, supported);
      if (!sameBaseLanguage(supported, this.getPageLanguage())) {
        await Promise.race([
          save,
          new Promise<void>((resolve) =>
            setTimeout(resolve, this.SAVE_BEFORE_SWITCH_TIMEOUT_MS)
          ),
        ]);
      }
    }
    await this.languageService.switchLanguage(language);
  }

  private applyUserLanguage(userId: number, preferredLanguage: string | null): void {
    if (!this.languageService.isEnabled()) return;
    if (this.getLoggedInUserId() !== userId) return;

    const pageLanguage = this.getPageLanguage();
    const key = `${this.readStorage("token")}:${userId}:${preferredLanguage}:${pageLanguage}`;
    if (key === this.lastSyncKey) return;
    this.lastSyncKey = key;

    if (preferredLanguage === null) {
      void this.saveLanguage(userId, pageLanguage);
      return;
    }
    const preferred = toSupportedLanguageCode(preferredLanguage);
    if (!preferred || sameBaseLanguage(preferred, pageLanguage)) return;
    void this.languageService.switchLanguage(preferred);
  }

  private saveLanguage(userId: number, language: string): Promise<void> {
    return firstValueFrom(
      this.http.patch<{ preferredLanguage: string | null }>(
        `${this.urlApi}/users/${userId}/language`,
        { language: language.split("-")[0] }
      )
    ).then(
      () => undefined,
      (error) => console.warn("[UserLanguageSync] No se pudo guardar el idioma:", error)
    );
  }

  private getPageLanguage(): string {
    return (
      this.languageService.getTargetLanguage() ??
      this.languageService.currentLanguage()
    );
  }

  private getLoggedInUserId(): number | null {
    if (!this.readStorage("token")) return null;
    const userId = Number(this.readStorage("userId"));
    return Number.isInteger(userId) && userId > 0 ? userId : null;
  }

  private readStorage(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
}
