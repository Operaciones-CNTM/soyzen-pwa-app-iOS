import { Injectable, NgZone, computed, inject, signal } from "@angular/core";
import { NavigationEnd, Router } from "@angular/router";
import { filter } from "rxjs/operators";
import { ContentFeaturesService } from "./content-features.service";
import {
  SUPPORTED_LANGUAGES,
  normalizeLanguageCode,
  toSupportedLanguageCode,
} from "../utils/language";

/**
 * Claves con el idioma del dispositivo. Cerrar sesión las conserva: el
 * dispositivo sigue en el último idioma usado entre sesiones.
 */
export const LANGUAGE_STORAGE_KEYS: readonly string[] = [
  "soyzen_explicit_language",
  "weglot_selected_language",
];

@Injectable({
  providedIn: "root",
})
export class WeglotLanguageService {
  private readonly ngZone = inject(NgZone);
  private readonly router = inject(Router);
  private readonly contentFeatures = inject(ContentFeaturesService);
  /** Multilenguaje público encendido en la API; apagado, no hay selector ni Weglot. */
  readonly isEnabled = this.contentFeatures.localizationEnabled;
  private readonly STORAGE_KEY = "weglot_selected_language";
  /**
   * Idioma elegido explícitamente en un selector. `STORAGE_KEY` no sirve para esto porque
   * también se rellena con el idioma que Weglot reporta sin intervención de la persona.
   */
  private readonly EXPLICIT_STORAGE_KEY = "soyzen_explicit_language";
  /**
   * Idiomas que ofrece el selector. La configuración de Weglot puede incluir
   * otros (p. ej. rumano) que el producto no quiere mostrar: se filtran aquí
   * y una elección guardada no soportada se ignora.
   */
  private readonly SUPPORTED_LANGUAGES = SUPPORTED_LANGUAGES;
  /** Clase que index.html pone en <html> mientras Weglot traduce la carga inicial. */
  private readonly TRANSLATING_CLASS = "wg-translating";
  private readonly ENABLE_FORCED_RETRANSLATION = false;

  readonly currentLanguage = signal<string>("es");
  readonly availableLanguages = signal<string[]>([]);
  readonly hasWeglotReported = signal<boolean>(false);
  /**
   * Idioma resuelto al arrancar sin elección explícita (ver
   * `applyInitialLanguage`). Igual que la elección explícita, no cambia hasta
   * recargar: la API sigue sirviendo el contenido en ese idioma.
   */
  private readonly initialLanguage = signal<string | null>(null);
  /**
   * Idioma de la página para el contenido de la API: el efectivo
   * (`getTargetLanguage`), que solo cambia recargando. Weglot no debe moverlo:
   * al arrancar en el original y pasar al efectivo reporta un instante el
   * original, y las hojas ya servidas perderían la marca.
   */
  readonly contentLanguage = computed<string>(
    () => this.getTargetLanguage() ?? this.currentLanguage()
  );

  private resolveLanguageResolved!: () => void;
  /**
   * Se cumple cuando, con el multilenguaje encendido, ya se conoce el idioma
   * efectivo (`getTargetLanguage`). Apagado, no se cumple nunca.
   */
  readonly languageResolved = new Promise<void>((resolve) => {
    this.resolveLanguageResolved = resolve;
  });

  markWeglotReported(reported = true): void {
    this.hasWeglotReported.set(reported);
  }

  constructor() {
    this.syncDocumentHtmlLang(this.getTargetLanguage() ?? this.currentLanguage());
  }

  syncDocumentHtmlLang(lang: string | null | undefined): void {
    if (typeof document === "undefined" || !document?.documentElement) return;
    const normalized = this.normalizeLanguageCode(lang);
    const base = normalized ? normalized.split("-")[0] : "es";
    const supported = this.SUPPORTED_LANGUAGES.has(base) ? base : "es";
    document.documentElement.lang = supported;
  }

  private listenersBound = false;
  private routeSyncBound = false;
  private syncAttempt = 0;
  private initBootstrapped = false;
  private weglotInitPolling = false;
  private initSkipLogged = false;
  private lastForceRetranslateAt = 0;
  private readonly FORCE_RETRANSLATE_MIN_INTERVAL_MS = 1200;
  private hasForcedRetranslateForCurrentRoute = false;
  private lastOverlayNudgeAt = 0;
  private readonly OVERLAY_NUDGE_MIN_INTERVAL_MS = 320;
  /** Tras `switchLanguage`, el overlay del menú puede quedar sin traducir hasta un refuerzo puntual. */
  private pendingOverlayTranslationSync = false;
  private overlaySyncTargetLanguage: string | null = null;
  private overlaySyncBackupTimerId: ReturnType<typeof setTimeout> | null = null;
  private readonly OVERLAY_SYNC_BACKUP_MS = 1000;

  /** IDs de los setTimeout pendientes de traducción — se cancelan en cada nueva navegación. */
  private pendingTranslationIds: number[] = [];
  private pendingPersistedRestoreIds: number[] = [];
  private lastPersistedRestoreAt = 0;
  private readonly PERSISTED_RESTORE_MIN_INTERVAL_MS = 400;
  private debugEnabled = false;
  private isApplyingTranslation = false;
  private applyStep2Id: number | null = null;

  init(): void {
    // Apagado en la API: Weglot no se inicializa y la página queda en el original.
    if (!this.isEnabled()) return;
    if (!this.initBootstrapped) {
      this.initBootstrapped = true;
      this.debug("init bootstrap", {
        path: window.location.pathname,
        stored: localStorage.getItem(this.STORAGE_KEY),
      });
      this.sanitizeStoredLanguages();
      this.applyInitialLanguage();
      this.bindRouteSync();
      this.waitForWeglotAndInit();
      this.hideNativeWeglotWidget();
      return;
    }

    if (!this.initSkipLogged) {
      this.initSkipLogged = true;
      this.debug("init skipped (already bootstrapped)", {
        path: window.location.pathname,
        stored: localStorage.getItem(this.STORAGE_KEY),
      });
    }

    this.syncCurrentLanguageFromWeglot();
    this.syncLanguages();
  }

  /**
   * Resuelve el idioma efectivo al encender el multilenguaje. Sin elección
   * explícita, la interfaz va al idioma en que la API sirve el contenido sin
   * `x-context-language` (navegador → país); si no sugiere uno que el producto
   * ofrezca, al del navegador; si tampoco, al español. Eso no es una elección
   * explícita: no se guarda como tal, no recarga ni cambia el header, porque la
   * API ya sirve ese idioma. `weglot_selected_language` y `wglang` no cuentan:
   * Weglot ya corría en producción y los escribió sin que nadie eligiera.
   * `setupWeglot` lleva Weglot hasta el idioma efectivo con la restauración.
   */
  private applyInitialLanguage(): void {
    if (!this.getExplicitLanguage()) {
      const resolved =
        toSupportedLanguageCode(this.contentFeatures.suggestedLanguage()) ??
        this.getBrowserLanguage() ??
        "es";
      // Weglot trabaja con el código base (`en-US` → `en`).
      this.initialLanguage.set(resolved.split("-")[0]);
    }
    const target = this.getTargetLanguage() ?? "es";
    this.debug("applyInitialLanguage", {
      target,
      explicit: this.getExplicitLanguage(),
      suggested: this.contentFeatures.suggestedLanguage(),
    });
    this.persistSelectedLanguage(target);
    this.forgetStaleWeglotLanguage(target);
    this.currentLanguage.set(target);
    this.syncDocumentHtmlLang(target);
    this.resolveLanguageResolved();
  }

  /**
   * Sin esto, Weglot podría arrancar en el idioma que recordaba y la
   * restauración lo devolvería enseguida al efectivo: un cambio visible de más.
   */
  private forgetStaleWeglotLanguage(target: string): void {
    if (window.__weglotInitialized) return;
    const stored = this.normalizeLanguageCode(this.readStorage("wglang"));
    if (stored && stored.split("-")[0] !== target.split("-")[0]) {
      localStorage.removeItem("wglang");
    }
  }

  /** Primer idioma del navegador que ofrece el producto, en orden de preferencia. */
  private getBrowserLanguage(): string | null {
    for (const language of this.readBrowserLanguages()) {
      const supported = toSupportedLanguageCode(language);
      if (supported) return supported;
    }
    return null;
  }

  private readBrowserLanguages(): readonly string[] {
    if (typeof navigator === "undefined") return [];
    if (navigator.languages?.length) return navigator.languages;
    return navigator.language ? [navigator.language] : [];
  }

  /**
   * Con el multilenguaje apagado: muestra la página que index.html pudo ocultar
   * por un idioma guardado y deja el documento en el idioma original.
   */
  showOriginalLanguage(): void {
    if (typeof document === "undefined") return;
    document.documentElement.classList.remove(this.TRANSLATING_CLASS);
    document.documentElement.lang = "es";
  }

  forceRetranslateCurrentView(): void {
    if (!this.ENABLE_FORCED_RETRANSLATION) return;
    if (this.hasForcedRetranslateForCurrentRoute) {
      return;
    }

    const now = Date.now();
    if (now - this.lastForceRetranslateAt < this.FORCE_RETRANSLATE_MIN_INTERVAL_MS) {
      return;
    }
    this.lastForceRetranslateAt = now;
    this.hasForcedRetranslateForCurrentRoute = true;

    this.syncCurrentLanguageFromWeglot();
    this.syncLanguages();
    this.syncLanguagesFromDOM();
    this.scheduleTranslation([200, 600, 1200]);
    window.setTimeout(() => this.syncLanguagesFromDOM(), 400);
  }

  refreshForDynamicContent(): void {
    if (!this.ENABLE_FORCED_RETRANSLATION) return;
    // Cancela timeouts previos (de NavigationEnd) y programa nuevos
    // con delays escalonados para cubrir el render lazy del paywall.
    this.syncCurrentLanguageFromWeglot();
    this.syncLanguages();
    this.scheduleTranslation([200, 500, 1000, 1800, 2800]);
  }

  /**
   * Reaplica el idioma guardado tras render dinámico (p. ej. subscription-success tras Stripe).
   */
  syncDynamicView(): void {
    if (!window.Weglot) return;
    this.syncCurrentLanguageFromWeglot();
    this.schedulePersistedLanguageRestore([0, 200, 600, 1200]);
  }

  /**
   * Llamar desde `mat-menu` al abrir (`menuOpened`). Solo hace el refuerzo **una vez**
   * si aún estaba pendiente tras `switchLanguage` — no parpadea en cada apertura normal.
   */
  notifyMatMenuOverlayOpened(): void {
    if (!this.pendingOverlayTranslationSync) {
      return;
    }
    this.clearOverlaySyncBackupTimer();
    this.pendingOverlayTranslationSync = false;
    this.nudgeTranslationForCdkOverlays({
      extraMenuFrames: true,
      forceTargetLanguage: this.overlaySyncTargetLanguage,
    });
    this.overlaySyncTargetLanguage = null;
  }

  /**
   * Refuerzo interno: overlays CDK (mat-menu, etc.) a veces quedan desincronizados.
   * No enganchar a `languageChanged` (bucle de parpadeos con doble `switchTo`).
   */
  private nudgeTranslationForCdkOverlays(nudgeOpts?: {
    extraMenuFrames?: boolean;
    forceTargetLanguage?: string | null;
  }): void {
    const switchTo = window.Weglot?.switchTo;
    if (!switchTo) return;

    const currentFromWeglot = this.normalizeLanguageCode(window.Weglot?.getCurrentLang?.());
    const forcedTarget = this.normalizeLanguageCode(nudgeOpts?.forceTargetLanguage);
    const targetLanguage = forcedTarget || currentFromWeglot;
    if (!targetLanguage) return;

    const weglotOptions = window.Weglot?.options as
      | { language_from?: string; originalLanguage?: string }
      | undefined;
    const original = this.normalizeLanguageCode(weglotOptions?.language_from || weglotOptions?.originalLanguage);
    if (!original) return;

    const destinations = this.getConfiguredDestinationLanguages();

    const pickHop = (): string | null => {
      if (targetLanguage !== original) {
        return original;
      }
      const others = destinations.filter((code) => code !== targetLanguage);
      if (others.length === 0) {
        return null;
      }
      const nonEn = others.find((c) => c.split("-")[0] !== "en");
      return nonEn ?? others[0];
    };

    const hop = pickHop();
    if (!hop || hop === targetLanguage) {
      return;
    }

    const now = Date.now();
    if (!nudgeOpts?.extraMenuFrames && now - this.lastOverlayNudgeAt < this.OVERLAY_NUDGE_MIN_INTERVAL_MS) {
      return;
    }
    this.lastOverlayNudgeAt = now;

    this.ngZone.runOutsideAngular(() => {
      const finish = (target: string) => {
        try {
          switchTo(target);
        } catch {
          /* noop */
        }
        this.ngZone.run(() => {
          const after = this.normalizeLanguageCode(window.Weglot?.getCurrentLang?.());
          if (after) {
            this.currentLanguage.set(after);
            this.persistSelectedLanguage(after);
          }
        });
      };

      const run = () => {
        try {
          switchTo(hop);
        } catch {
          /* noop */
        }
        if (nudgeOpts?.extraMenuFrames) {
          window.setTimeout(() => finish(targetLanguage), 70);
          return;
        }
        requestAnimationFrame(() => finish(targetLanguage));
      };

      const scheduleEntry = () => {
        if (nudgeOpts?.extraMenuFrames) {
          requestAnimationFrame(() => requestAnimationFrame(run));
          return;
        }
        requestAnimationFrame(run);
      };

      scheduleEntry();
    });
  }

  private clearOverlaySyncBackupTimer(): void {
    if (this.overlaySyncBackupTimerId !== null) {
      clearTimeout(this.overlaySyncBackupTimerId);
      this.overlaySyncBackupTimerId = null;
    }
  }

  /**
   * Marca que hace falta un refuerzo del overlay (mat-menu). Se ejecuta al **primer**
   * `menuOpened` o, si no abren menú, tras `OVERLAY_SYNC_BACKUP_MS` (sin bucles).
   * El respaldo NO limpia el flag pendiente: si el overlay aún no existe, el refuerzo
   * definitivo se hace al abrir el menú.
   */
  private markPendingOverlayTranslationSync(): void {
    this.pendingOverlayTranslationSync = true;
    this.overlaySyncTargetLanguage = this.getTargetLanguage();
    this.clearOverlaySyncBackupTimer();
    this.overlaySyncBackupTimerId = setTimeout(() => {
      this.overlaySyncBackupTimerId = null;
      if (!this.pendingOverlayTranslationSync) {
        return;
      }
      this.nudgeTranslationForCdkOverlays({
        forceTargetLanguage: this.overlaySyncTargetLanguage,
      });
    }, this.OVERLAY_SYNC_BACKUP_MS);
  }

  /**
   * Programa llamadas a applyTranslation en los delays indicados.
   * Cancela cualquier traducción programada previamente para evitar
   * conflictos entre llamadas concurrentes de switchTo.
   */
  private scheduleTranslation(delays: number[]): void {
    if (!this.ENABLE_FORCED_RETRANSLATION) return;
    this.cancelPendingTranslations(false);
    this.debug("scheduleTranslation", { delays, path: window.location.pathname });
    delays.forEach((delay) => {
      const id = window.setTimeout(() => {
        this.debug("scheduleTranslation tick", { delay, path: window.location.pathname });
        this.applyTranslation();
      }, delay);
      this.pendingTranslationIds.push(id);
    });
  }

  private cancelPendingTranslations(cancelActiveApply = true): void {
    this.pendingTranslationIds.forEach((id) => window.clearTimeout(id));
    this.pendingTranslationIds = [];
    this.cancelPendingPersistedRestore();
    if (cancelActiveApply && this.applyStep2Id !== null) {
      window.clearTimeout(this.applyStep2Id);
      this.applyStep2Id = null;
      this.isApplyingTranslation = false;
    }
  }

  private cancelPendingPersistedRestore(): void {
    this.pendingPersistedRestoreIds.forEach((id) => window.clearTimeout(id));
    this.pendingPersistedRestoreIds = [];
  }

  private schedulePersistedLanguageRestore(delays: number[]): void {
    this.cancelPendingPersistedRestore();
    this.debug("schedulePersistedLanguageRestore", { delays, path: window.location.pathname });
    delays.forEach((delay) => {
      const id = window.setTimeout(() => this.restorePersistedLanguageIfNeeded(), delay);
      this.pendingPersistedRestoreIds.push(id);
    });
  }

  private restorePersistedLanguageIfNeeded(): void {
    const switchTo = window.Weglot?.switchTo;
    if (!switchTo || !window.__weglotInitialized) return;

    const persisted = this.getTargetLanguage();
    if (!persisted) return;

    const now = Date.now();
    if (now - this.lastPersistedRestoreAt < this.PERSISTED_RESTORE_MIN_INTERVAL_MS) {
      return;
    }
    this.lastPersistedRestoreAt = now;

    const weglotCurrent = this.normalizeLanguageCode(window.Weglot?.getCurrentLang?.());
    const weglotOptions = window.Weglot?.options as
      | { language_from?: string; originalLanguage?: string }
      | undefined;
    const original =
      this.normalizeLanguageCode(weglotOptions?.language_from || weglotOptions?.originalLanguage) || "es";
    const persistedBase = persisted.split("-")[0];
    const currentBase = (weglotCurrent || original).split("-")[0];
    const isSubscriptionSuccessPage = window.location.pathname.includes("subscription-success");

    this.syncCurrentLanguageFromWeglot();

    if (isSubscriptionSuccessPage && persisted !== original) {
      this.debug("restorePersistedLanguageIfNeeded: nudge subscription-success", { persisted });
      this.nudgeTranslationForCdkOverlays({ forceTargetLanguage: persisted });
      return;
    }

    if (currentBase !== persistedBase) {
      this.debug("restorePersistedLanguageIfNeeded: switchLanguage", { persisted, weglotCurrent });
      void this.switchLanguage(persisted, false);
    }
  }

  /**
   * Fuerza re-traducción del DOM actual haciendo un doble switchTo:
   * original → target. Esto obliga a Weglot a re-procesar todo el DOM
   * aunque crea que ya está en el idioma correcto.
   *
   * NO usa flags de concurrencia — en su lugar, cancelPendingTranslations
   * evita que haya múltiples cadenas de switchTo en vuelo.
   */
  private applyTranslation(): void {
    if (!this.ENABLE_FORCED_RETRANSLATION) return;
    if (this.isApplyingTranslation) {
      this.debug("applyTranslation skipped: already running");
      return;
    }

    const switchTo = window.Weglot?.switchTo;
    if (!switchTo) {
      this.debug("switchTo not available");
      return;
    }

    const persisted = this.getTargetLanguage();
    const pivot = this.getRetranslationPivotLanguage(persisted);
    const weglotCurrent = this.normalizeLanguageCode(window.Weglot?.getCurrentLang?.());

    this.debug("applyTranslation", { persisted, pivot, weglotCurrent });

    if (!persisted) return;
    if (!pivot) {
      this.debug("No pivot language available, switching directly to persisted", { persisted });
      try {
        switchTo(persisted);
      } catch (e) {
        this.debug("Error switching directly to persisted", { error: e });
      }
      return;
    }

    // Paso 1: cambiar a un idioma pivote válido para forzar re-procesado del DOM
    this.debug("Step 1: switching to pivot", { pivot });
    this.isApplyingTranslation = true;
    try {
      switchTo(pivot);
    } catch (e) {
      this.debug("Error switching to pivot", { error: e });
    }

    // Paso 2: tras delay generoso, forzar al idioma destino
    this.applyStep2Id = window.setTimeout(() => {
      this.debug("Step 2: switching to persisted", { persisted });
      try {
        switchTo(persisted);
      } catch (e) {
        this.debug("Error switching to persisted", { error: e });
      }
      const afterLang = window.Weglot?.getCurrentLang?.();
      this.debug("After switch, Weglot reports", { afterLang });
      this.ngZone.run(() => this.currentLanguage.set(persisted));
      this.isApplyingTranslation = false;
      this.applyStep2Id = null;
    }, 250);
  }

  /**
   * Idioma elegido explícitamente por la persona, o `null` si nunca eligió uno.
   * Es la fuente del header `x-context-language`.
   */
  getExplicitLanguage(): string | null {
    const language = this.normalizeLanguageCode(
      this.readStorage(this.EXPLICIT_STORAGE_KEY)
    );
    if (language && !this.SUPPORTED_LANGUAGES.has(language.split("-")[0])) {
      return null;
    }
    return language;
  }

  /**
   * Lee el almacenamiento sin propagar errores: con el almacenamiento
   * bloqueado `localStorage` lanza `SecurityError`, y esta lectura corre en el
   * interceptor de cada petición a la API.
   */
  private readStorage(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  /** Descarta elecciones guardadas en idiomas que el producto ya no ofrece. */
  private sanitizeStoredLanguages(): void {
    if (!this.getExplicitLanguage()) {
      localStorage.removeItem(this.EXPLICIT_STORAGE_KEY);
    }
    const selected = this.normalizeLanguageCode(
      localStorage.getItem(this.STORAGE_KEY)
    );
    if (selected && !this.SUPPORTED_LANGUAGES.has(selected.split("-")[0])) {
      localStorage.removeItem(this.STORAGE_KEY);
    }
    const weglotStored = this.normalizeLanguageCode(localStorage.getItem("wglang"));
    if (weglotStored && !this.SUPPORTED_LANGUAGES.has(weglotStored.split("-")[0])) {
      localStorage.removeItem("wglang");
    }
  }

  /**
   * Idioma efectivo de la página: la elección explícita del selector (la misma
   * que pide el contenido a la API) o, sin ella, el resuelto al encender el
   * multilenguaje (sugerencia de la API → navegador → español). Una sola fuente
   * evita interfaz y contenido en idiomas distintos. `null` antes de encenderlo
   * sin elección explícita. `weglot_selected_language` y `wglang` solo reflejan
   * lo que aplicó Weglot: no deciden. index.html oculta la página al arrancar
   * solo por una elección explícita que no sea español.
   */
  getTargetLanguage(): string | null {
    return this.getExplicitLanguage() ?? this.initialLanguage();
  }

  async switchLanguage(language: string, isExplicitChoice = true): Promise<void> {
    if (!this.isEnabled()) return;
    const normalized = this.normalizeLanguageCode(language) || language.toLowerCase();
    if (!this.SUPPORTED_LANGUAGES.has(normalized.split("-")[0])) return;
    this.syncDocumentHtmlLang(normalized);
    if (!isExplicitChoice) {
      await this.applyWeglotLanguage(normalized);
      return;
    }
    // La elección explícita se guarda aunque Weglot no haya cargado: decide el
    // idioma del contenido que entrega la API (header x-context-language).
    const previousExplicit = this.getExplicitLanguage();
    this.persistExplicitLanguage(normalized);
    const changed = previousExplicit !== this.getExplicitLanguage();
    if (changed) {
      // El contenido ya cargado vino en el idioma anterior; se recarga para
      // pedirlo a la API en el nuevo. Se oculta antes para no mostrar ni el
      // cambio intermedio ni el destello del idioma original al recargar.
      this.reloadPending = true;
      this.hidePageUntilTranslated();
    }
    if (!changed) {
      await this.applyWeglotLanguage(normalized);
      return;
    }
    // Aunque Weglot falle o no termine, la recarga es la que pide el contenido
    // nuevo, vuelve a aplicar Weglot y muestra la página que se acaba de ocultar.
    try {
      await Promise.race([
        this.applyWeglotLanguage(normalized),
        new Promise<void>((resolve) => setTimeout(resolve, this.WEGLOT_SWITCH_BEFORE_RELOAD_MS)),
      ]);
    } finally {
      this.reloadPage();
    }
  }

  /** Espera máxima por Weglot antes de recargar tras una elección explícita. */
  readonly WEGLOT_SWITCH_BEFORE_RELOAD_MS = 1000;

  private reloadPending = false;

  /** Mismo límite que index.html: la página nunca queda oculta si algo falla. */
  private readonly REVEAL_SAFETY_MS = 2500;

  private hidePageUntilTranslated(): void {
    const html = document.documentElement;
    html.classList.add(this.TRANSLATING_CLASS);
    setTimeout(() => html.classList.remove(this.TRANSLATING_CLASS), this.REVEAL_SAFETY_MS);
  }

  /**
   * Muestra la página que index.html ocultó mientras Weglot traducía, solo
   * cuando Weglot ya está en el idioma esperado (si arrancó en el original y
   * luego se restaura el guardado, mostrarla antes sería el destello).
   */
  private revealIfTranslatedTo(language: unknown): void {
    if (this.reloadPending) return;
    const target = this.getTargetLanguage()?.split("-")[0];
    const current = this.normalizeLanguageCode(language)?.split("-")[0];
    if (target && target !== "es" && current !== target) return;
    document.documentElement.classList.remove(this.TRANSLATING_CLASS);
  }

  /**
   * Indica si un contenido que la API sirvió en `servedLanguage` ya está en el
   * idioma de la página, para que Weglot no lo vuelva a traducir.
   */
  isServedInPageLanguage(servedLanguage: string | null | undefined): boolean {
    const served = this.normalizeLanguageCode(servedLanguage)?.split("-")[0];
    const page = this.normalizeLanguageCode(
      this.getTargetLanguage() ?? this.currentLanguage()
    )?.split("-")[0];
    return Boolean(served) && served === page;
  }

  private reloadPage(): void {
    window.location.reload();
  }

  private async applyWeglotLanguage(normalized: string): Promise<void> {
    const switchTo = window.Weglot?.switchTo;
    if (!switchTo) return;
    this.hasWeglotReported.set(true);

    // Cancelar traducciones automáticas para que no interfieran con la del usuario.
    this.cancelPendingTranslations(true);
    this.clearOverlaySyncBackupTimer();
    this.pendingOverlayTranslationSync = false;
    this.overlaySyncTargetLanguage = null;

    // Guardamos la intención del usuario inmediatamente para mantener consistencia
    // entre rutas aunque Weglot tarde en aplicar el cambio.
    this.persistSelectedLanguage(normalized);
    const current = this.normalizeLanguageCode(window.Weglot?.getCurrentLang?.()) || "es";
    const base = normalized.split("-")[0];

    const candidates = [
      normalized,
      base,
      ...this.availableLanguages().filter((code) => code === base || code.startsWith(`${base}-`)),
      ...this.extractLanguagesFromWeglot(window.Weglot).filter(
        (code) => code === base || code.startsWith(`${base}-`)
      ),
    ].filter(Boolean);

    const uniqueCandidates = [...new Set(candidates)];

    for (const candidate of uniqueCandidates) {
      try {
        await Promise.resolve(switchTo(candidate));
      } catch {
        // Intentar siguiente variante.
      }

      await new Promise<void>((resolve) => window.setTimeout(resolve, 120));
      const after = this.normalizeLanguageCode(window.Weglot?.getCurrentLang?.());
      if (after && (after === candidate || after === base || after.startsWith(`${base}-`))) {
        this.currentLanguage.set(after);
        this.persistSelectedLanguage(after);
        this.overlaySyncTargetLanguage = after;
        this.markPendingOverlayTranslationSync();
        return;
      }
      if (after && after !== current) {
        this.currentLanguage.set(after);
        this.persistSelectedLanguage(after);
        this.overlaySyncTargetLanguage = after;
        this.markPendingOverlayTranslationSync();
        return;
      }
    }

    // Fallback: si no hubo match explícito, resincronizar con estado real de Weglot.
    this.syncLanguages();
  }

  /**
   * Etiqueta del selector en español siempre, con fallback al código en
   * mayúsculas: el selector no debe cambiar de idioma junto con la página.
   */
  getLanguageLabel(language: string): string {
    const normalized = this.normalizeLanguageCode(language) || language.toLowerCase();
    const fixed: Record<string, string> = {
      es: "Español",
      en: "English",
    };
    return fixed[normalized.split("-")[0]] ?? normalized.toUpperCase();
  }

  private waitForWeglotAndInit(): void {
    if (this.weglotInitPolling) return;
    this.weglotInitPolling = true;

    const MAX_ATTEMPTS = 40;
    let attempts = 0;

    this.ngZone.runOutsideAngular(() => {
      const interval = window.setInterval(() => {
        attempts++;

        if (window.Weglot) {
          window.clearInterval(interval);
          this.weglotInitPolling = false;
          this.ngZone.run(() => this.setupWeglot());
        } else if (attempts >= MAX_ATTEMPTS) {
          window.clearInterval(interval);
          this.weglotInitPolling = false;
          this.ngZone.run(() => this.availableLanguages.set(["es", "en"]));
        }
      }, 250);
    });
  }

  private setupWeglot(): void {
    if (!window.Weglot) return;

    if (!this.listenersBound) {
      this.listenersBound = true;

      window.Weglot.on?.("languageChanged", (newLang?: unknown) => {
        // Weglot lo emite con la página ya traducida.
        this.hasWeglotReported.set(true);
        this.revealIfTranslatedTo(newLang);
        const supported = this.toSupportedLanguage(newLang);
        this.syncDocumentHtmlLang(supported);
        this.ngZone.run(() => {
          this.currentLanguage.set(supported);
        });
      });

      window.Weglot.on?.("initialized", () => {
        this.hasWeglotReported.set(true);
        // En otro idioma, Weglot ya informa el destino pero aún no tradujo:
        // se espera a languageChanged. En el original no hay nada que esperar.
        const initial = window.Weglot?.getCurrentLang?.();
        if (this.normalizeLanguageCode(initial)?.split("-")[0] === "es") {
          this.revealIfTranslatedTo(initial);
        }
        this.ngZone.run(() => {
          this.syncLanguages();
          this.scheduleTranslation([100, 400]);
          this.schedulePersistedLanguageRestore([100, 400]);
        });
      });

      window.Weglot.on?.("switchersReady", () => {
        this.hasWeglotReported.set(true);
        this.ngZone.run(() => {
          this.syncLanguagesFromDOM();
          this.scheduleTranslation([100, 400]);
          this.schedulePersistedLanguageRestore([100, 400]);
        });
      });
    }

    if (!window.__weglotInitialized) {
      window.Weglot.initialize({
        api_key: "wg_aad3fa7808b2b14904a5a94a6a75884e2",
        excluded_blocks:
          ".material-symbols-rounded, .material-icons, .notranslate, [data-wg-notranslate]",
        // Ayuda a incluir nodos dinámicos/lazy en SPA (paywall incluido).
        extra_merged_selectors: [
          "body",
          ".cdk-overlay-container",
          ".paywall-container",
          ".paywall-web",
          ".paywall-mobile",
          ".paywall-international-mobile",
          ".content-success",
        ],
      });
      window.__weglotInitialized = true;
    } else {
      this.syncLanguages();
    }

    // Refuerzo inmediato para evitar estado visual desfasado tras navegación.
    this.syncCurrentLanguageFromWeglot();
    this.scheduleTranslation([100, 500]);
    this.schedulePersistedLanguageRestore([100, 500, 1200]);
  }

  private syncLanguagesFromDOM(): void {
    const currentLang = this.normalizeLanguageCode(window.Weglot?.getCurrentLang?.()) || "es";
    const langNodes = document.querySelectorAll<HTMLElement>(
      "[data-l], [data-language-to], .wg-li, .country-selector li, aside[data-wg-notranslate] li"
    );

    const langs: string[] = [];
    langNodes.forEach((el) => {
      const code =
        el.getAttribute("data-l") ||
        el.getAttribute("data-language-to") ||
        el.getAttribute("lang");
      const normalizedCode = this.normalizeLanguageCode(code);
      if (normalizedCode) {
        langs.push(normalizedCode);
      }
    });

    const fromWeglotOptions = this.extractLanguagesFromWeglot(window.Weglot);
    this.setAvailableLanguages([...langs, ...fromWeglotOptions, currentLang], currentLang);
  }

  private syncLanguages(): void {
    if (!window.Weglot) return;

    const wg = window.Weglot as any;
    const currentLang = this.normalizeLanguageCode(wg.getCurrentLang?.()) || "es";
    const fromWeglotOptions = this.extractLanguagesFromWeglot(wg);
    const hasEnoughLanguages = this.setAvailableLanguages(
      [...fromWeglotOptions, currentLang],
      currentLang
    );

    if (!hasEnoughLanguages) {
      this.ngZone.runOutsideAngular(() => {
        if (this.syncAttempt < 20) {
          this.syncAttempt += 1;
          window.setTimeout(() => this.ngZone.run(() => this.syncLanguages()), 300);
        } else {
          this.ngZone.run(() => this.setAvailableLanguages([currentLang], currentLang));
        }
      });
    }
  }

  private syncCurrentLanguageFromWeglot(): void {
    const rawCurrent = window.Weglot?.getCurrentLang?.();
    const currentLang = this.normalizeLanguageCode(rawCurrent);
    if (!currentLang) return;
    this.hasWeglotReported.set(true);

    const persisted = this.getTargetLanguage();
    if (persisted) {
      // El signal refleja el idioma efectivo aunque Weglot aún no lo haya
      // aplicado (se forzará después).
      this.currentLanguage.set(persisted);
      this.syncDocumentHtmlLang(persisted);
    } else {
      const supported = this.toSupportedLanguage(currentLang);
      this.currentLanguage.set(supported);
      if (this.isSupportedLanguageCode(currentLang)) {
        this.persistSelectedLanguage(supported);
      }
      this.syncDocumentHtmlLang(supported);
    }
  }

  private toSupportedLanguage(code: unknown, fallback = "es"): string {
    const normalized = this.normalizeLanguageCode(code);
    if (!normalized) return fallback;
    const base = normalized.split("-")[0];
    return this.SUPPORTED_LANGUAGES.has(base) ? normalized : fallback;
  }

  private isSupportedLanguageCode(code: unknown): boolean {
    const normalized = this.normalizeLanguageCode(code);
    if (!normalized) return false;
    return this.SUPPORTED_LANGUAGES.has(normalized.split("-")[0]);
  }

  private extractLanguagesFromWeglot(weglot: unknown): string[] {
    const wg = weglot as any;
    if (!wg) return [];

    const options = wg.options || {};
    const languages = new Set<string>();

    const addLanguage = (value: unknown) => {
      const normalized = this.normalizeLanguageCode(value);
      if (normalized) languages.add(normalized);
    };

    const addMany = (value: unknown) => {
      if (!value) return;

      if (Array.isArray(value)) {
        value.forEach((entry) => {
          if (typeof entry === "string") {
            addLanguage(entry);
            return;
          }
          if (entry && typeof entry === "object") {
            addLanguage((entry as any).language_to);
            addLanguage((entry as any).language_from);
            addLanguage((entry as any).code);
            addLanguage((entry as any).value);
          }
        });
        return;
      }

      if (typeof value === "string") {
        value.split(",").forEach((entry) => addLanguage(entry.trim()));
        return;
      }

      if (typeof value === "object") {
        Object.keys(value as Record<string, unknown>).forEach((key) => addLanguage(key));
      }
    };

    addLanguage(options.language_from);
    addLanguage(options.originalLanguage);
    addLanguage(wg.data?.request_url_language);
    addMany(options.languages);
    addMany(options.destinationLanguages);
    addMany(wg.languages);

    return [...languages];
  }

  private setAvailableLanguages(candidates: string[], currentLang: string): boolean {
    const normalizedCandidates = [...this.availableLanguages(), ...candidates, currentLang]
      .map((lang) => this.normalizeLanguageCode(lang))
      .filter((lang): lang is string => Boolean(lang))
      .filter((lang) => this.SUPPORTED_LANGUAGES.has(lang.split("-")[0]));

    const merged = [...new Set(normalizedCandidates)];
    const uniqueByLabel = new Set<string>();
    const dedupedByVisibleLabel: string[] = [];

    for (const language of merged) {
      const visibleLabel = this.getLanguageLabel(language).trim().toLowerCase();
      if (!visibleLabel) continue;
      if (uniqueByLabel.has(visibleLabel)) continue;
      uniqueByLabel.add(visibleLabel);
      dedupedByVisibleLabel.push(language);
    }

    this.availableLanguages.set(dedupedByVisibleLabel);
    if (dedupedByVisibleLabel.length > 0) {
      const normalizedCurrent = this.normalizeLanguageCode(currentLang);
      const isCurrentSupported =
        Boolean(normalizedCurrent) &&
        this.SUPPORTED_LANGUAGES.has(normalizedCurrent!.split("-")[0]);
      // El selector muestra el idioma efectivo aunque Weglot, que arranca en
      // el original, todavía no lo haya aplicado.
      const fallbackLang = isCurrentSupported ? normalizedCurrent! : "es";
      const target = this.getTargetLanguage() ?? fallbackLang;
      this.currentLanguage.set(target);
      this.syncDocumentHtmlLang(target);
    }

    return dedupedByVisibleLabel.length >= 2;
  }

  private normalizeLanguageCode(code: unknown): string | null {
    return normalizeLanguageCode(code);
  }

  private bindRouteSync(): void {
    if (this.routeSyncBound) return;
    this.routeSyncBound = true;

    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        this.debug("NavigationEnd", {
          path: window.location.pathname,
          weglotCurrent: window.Weglot?.getCurrentLang?.(),
          stored: localStorage.getItem(this.STORAGE_KEY),
        });
        // Cancelar traducciones programadas de la ruta anterior para evitar
        // que switchTo de la ruta vieja interfiera con la nueva.
        this.cancelPendingTranslations(true);
        this.hasForcedRetranslateForCurrentRoute = false;

        this.syncCurrentLanguageFromWeglot();
        this.syncLanguages();

        // Releer idiomas del widget DOM tras la navegación.
        window.setTimeout(() => {
          this.ngZone.run(() => this.syncLanguagesFromDOM());
        }, 300);

        // Programar traducción del nuevo DOM con delays escalonados.
        // El DOM de la nueva ruta necesita tiempo para renderizar.
        this.scheduleTranslation([300, 800, 1500]);
        this.schedulePersistedLanguageRestore([300, 800, 1500]);
      });
  }

  private debug(message: string, data?: unknown): void {
    if (!this.debugEnabled) return;
    if (data !== undefined) {
      console.warn(`[Weglot] ${message}`, data);
      return;
    }
    console.warn(`[Weglot] ${message}`);
  }

  private persistSelectedLanguage(language: string): void {
    const normalized = this.normalizeLanguageCode(language);
    if (!normalized) return;
    localStorage.setItem(this.STORAGE_KEY, normalized);
  }

  private persistExplicitLanguage(language: string): void {
    const normalized = this.normalizeLanguageCode(language);
    if (!normalized) return;
    localStorage.setItem(this.EXPLICIT_STORAGE_KEY, normalized);
  }

  private getRetranslationPivotLanguage(persisted: string | null): string | null {
    if (!persisted) return null;

    const persistedBase = persisted.split("-")[0];
    const destinations = this.getConfiguredDestinationLanguages();

    // Pivot estrictamente válido para Weglot: debe salir de destination languages.
    // Así evitamos errores tipo "xx isn't a language you have added".
    const strictPivot = destinations.find((lang) => {
      const base = lang.split("-")[0];
      return lang !== persisted && base !== persistedBase;
    });
    if (strictPivot) return strictPivot;

    // Si no hay base distinta, permitimos cualquier destino distinto.
    const fallbackPivot = destinations.find((lang) => lang !== persisted);
    return fallbackPivot || null;
  }

  private getConfiguredDestinationLanguages(): string[] {
    const options = window.Weglot?.options as any;
    if (!options) return [];

    const langs = new Set<string>();
    const add = (value: unknown) => {
      const normalized = this.normalizeLanguageCode(value);
      if (normalized) langs.add(normalized);
    };

    const addMany = (value: unknown) => {
      if (!value) return;
      if (Array.isArray(value)) {
        value.forEach((entry) => {
          if (typeof entry === "string") {
            add(entry);
            return;
          }
          if (entry && typeof entry === "object") {
            add((entry as any).language_to);
            add((entry as any).code);
            add((entry as any).value);
          }
        });
        return;
      }
      if (typeof value === "string") {
        value.split(",").forEach((entry) => add(entry.trim()));
      }
    };

    addMany(options.destinationLanguages);
    addMany(options.languages);
    return [...langs];
  }

  private hideNativeWeglotWidget(): void {
    const style = document.createElement("style");
    style.id = "weglot-hide-native";
    style.textContent = `
      .weglot-container,
      #weglot-listbox,
      .wg-default,
      .country-selector,
      [class*="weglot"] .wg-drop {
        display: none !important;
        visibility: hidden !important;
      }
    `;
    if (!document.getElementById("weglot-hide-native")) {
      document.head.appendChild(style);
    }
  }
}
