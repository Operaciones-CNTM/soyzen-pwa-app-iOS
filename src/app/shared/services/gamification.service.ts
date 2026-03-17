import { HttpClient } from "@angular/common/http";
import { Injectable, computed, inject, signal } from "@angular/core";
import { GamificationEvent, GamificationEventResponse, GamificationProgressResponse } from "@shared/interfaces/gamification.interface";
import { environment } from "../../../environments/environment";
import { BadgeGroupCode } from "@shared/enums/gamification.enum";

@Injectable({
  providedIn: "root",
})
export class GamificationService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = environment.apiUrl;

  private readonly _progress = signal<GamificationProgressResponse | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly progress = this._progress.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly hasProgress = computed(() => this._progress() !== null);

  readonly isStreakCompletedToday = computed(() => {
    const prog = this._progress();
    if (!prog || !prog.streak.lastEventAt) return false;

    // Comparar fecha del último evento con hoy (UTC-4 para VE por defecto o local)
    // Para simplificar, usamos la fecha ISO y comparamos el día
    const lastDate = new Date(prog.streak.lastEventAt).toISOString().split("T")[0];
    const today = new Date().toISOString().split("T")[0];
    return lastDate === today;
  });

  loadProgress(force = false, countryCode = "VE"): void {
    if (!force && (this._loading() || this._progress())) {
      return;
    }

    this._loading.set(true);
    this._error.set(null);

    this.http
      .get<GamificationProgressResponse>(
        `${this.urlApi}/gamification/progress/${countryCode}`
      )
      .subscribe({
        next: (response) => {
          this._progress.set(response);
        },
        error: () => {
          if (!this._progress()) {
            this._progress.set(null);
          }
          this._error.set("No se pudo cargar tu progreso.");
          this._loading.set(false);
        },
        complete: () => {
          this._loading.set(false);
        },
      });
  }

  refreshProgress(countryCode = "VE"): void {
    this.loadProgress(true, countryCode);
  }

  dismissInvitation(countryCode = "VE"): void {
    this.http
      .post<{ snoozed: boolean }>(
        `${this.urlApi}/gamification/invitations/streak/dismiss/${countryCode}`,
        {}
      )
      .subscribe({
        next: (response) => {
          const currentProgress = this._progress();
          if (currentProgress) {
            this._progress.set({
              ...currentProgress,
              invite: {
                ...currentProgress.invite,
                show: !response.snoozed,
              },
            });
          }
        },
      });
  }

  registerEvent(
    event: Omit<GamificationEvent, "badgeGroup" | "occurredAt">,
    countryCode = "VE"
  ): void {
    if (this.isStreakCompletedToday()) {
      return;
    }

    const payload: GamificationEvent = {
        ...event,
        badgeGroup: BadgeGroupCode.STREAK,
        occurredAt: new Date().toISOString()
    };

    this.http
      .post<GamificationEventResponse>(
        `${this.urlApi}/gamification/events/${countryCode}`,
        payload
      )
      .subscribe({
        next: (response) => {
          if (response.accepted) {
            const currentProgress = this._progress();
            if (currentProgress) {
              this._progress.set({
                ...currentProgress,
                streak: {
                  ...currentProgress.streak,
                  state: response.streakState,
                  currentCount: response.currentCount,
                  bestCount: response.bestCount,
                  lastEventAt: payload.occurredAt
                },
                // Si el backend devuelve insignias o progreso, podríamos actualizarlos aquí también
                nextBadgeProgress: response.nextBadgeProgress || currentProgress.nextBadgeProgress
              });
            }
          }
        }
      });
  }

  clearState(): void {
    this._progress.set(null);
    this._loading.set(false);
    this._error.set(null);
  }
}
