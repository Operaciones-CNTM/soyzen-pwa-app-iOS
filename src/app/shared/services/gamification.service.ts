import { HttpClient } from "@angular/common/http";
import { Injectable, computed, inject, signal } from "@angular/core";
import {
  BadgeGroupCode,
  GamificationBadgeStatus,
  GamificationCardState,
  StreakState,
} from "@shared/enums/gamification.enum";
import {
  GamificationEvent,
  GamificationEventResponse,
  GamificationHomeResponse,
  GamificationProgressResponse,
  GamificationState,
  GamificationStreak,
} from "@shared/interfaces/gamification.interface";
import { environment } from "../../../environments/environment";

@Injectable({
  providedIn: "root",
})
export class GamificationService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = environment.apiUrl;

  private readonly _gamificationState = signal<GamificationState | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly gamificationState = this._gamificationState.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly hasProgress = computed(() => this._gamificationState() !== null);

  readonly isStreakCompletedToday = computed(() => {
    const state = this._gamificationState();
    if (!state || !state.streak?.lastEventAt) return false;

    // Comparar fecha del último evento con hoy (UTC-4 para VE por defecto o local)
    // Para simplificar, usamos la fecha ISO y comparamos el día
    const lastDate = new Date(state.streak.lastEventAt)
      .toISOString()
      .split("T")[0];
    const today = new Date().toISOString().split("T")[0];
    return lastDate === today;
  });

  loadProgress(force = false, countryCode = "VE"): void {
    if (!force && (this._loading() || this._gamificationState()?.badges)) {
      return;
    }

    this._loading.set(true);
    this._error.set(null);

    this.http
      .get<GamificationProgressResponse>(
        `${this.urlApi}/gamification/progress/${countryCode}`,
      )
      .subscribe({
        next: (response) => {
          this._gamificationState.update((current) => {
            const newStreak = response.streak
              ? {
                  ...(current?.streak || {}),
                  ...response.streak,
                }
              : current?.streak || null;

            return {
              ...(current || {}),
              ...response,
              streak: newStreak,
            } as GamificationState;
          });
          console.log(this._gamificationState());
        },
        error: () => {
          if (!this._gamificationState()) {
            this._gamificationState.set(null);
          }
          this._error.set("No se pudo cargar tu progreso.");
          this._loading.set(false);
        },
        complete: () => {
          this._loading.set(false);
        },
      });
  }

  loadHome(force = false, countryCode = "VE"): void {
    if (!force && (this._loading() || this._gamificationState())) {
      return;
    }

    this._loading.set(true);
    this._error.set(null);

    this.http
      .get<GamificationHomeResponse>(
        `${this.urlApi}/gamification/home/${countryCode}`,
      )
      .subscribe({
        next: (response) => {
          this._gamificationState.update((current) => {
            const newStreak = response.streak
              ? {
                  ...(current?.streak || {}),
                  ...response.streak,
                }
              : current?.streak || null;

            return {
              ...(current || {}),
              ...response,
              streak: newStreak,
            } as GamificationState;
          });
          console.log(this._gamificationState());
        },
        error: () => {
          if (!this._gamificationState()) {
            this._gamificationState.set(null);
          }
          this._error.set("No se pudo cargar la información de gamificación.");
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
      .post<{
        snoozed: boolean;
      }>(
        `${this.urlApi}/gamification/invitations/streak/dismiss/${countryCode}`,
        {},
      )
      .subscribe({
        next: (response) => {
          const currentState = this._gamificationState();
          if (currentState) {
            this._gamificationState.set({
              ...currentState,
              invite: {
                ...currentState.invite,
                show: !response.snoozed,
              },
            });
          }
        },
      });
  }

  registerEvent(
    event: Omit<GamificationEvent, "badgeGroup" | "occurredAt">,
    countryCode = "VE",
  ): void {
    if (this.isStreakCompletedToday()) {
      return;
    }

    const payload: GamificationEvent = {
      ...event,
      badgeGroup: BadgeGroupCode.STREAK,
      occurredAt: new Date().toISOString(),
    };

    this.http
      .post<GamificationEventResponse>(
        `${this.urlApi}/gamification/events/${countryCode}`,
        payload,
      )
      .subscribe({
        next: (response) => {
          if (response.accepted) {
            this._gamificationState.update((current) => {
              if (!current) return null;

              // Actualizar insignias si el backend las envió
              let updatedBadges = current.badges;
              if (response.earnedBadges?.length > 0 && updatedBadges) {
                updatedBadges = updatedBadges.map((b) => {
                  const earnedMatch = response.earnedBadges.find(
                    (eb) => eb.code === b.code,
                  );
                  return earnedMatch
                    ? {
                        ...b,
                        ...earnedMatch,
                        status: GamificationBadgeStatus.EARNED,
                      }
                    : b;
                });
              }

              return {
                ...current,
                cardState:
                  response.streakState === StreakState.ACTIVE
                    ? GamificationCardState.ACTIVE
                    : current.cardState,
                streak: {
                  ...(current.streak || {}),
                  state: response.streakState,
                  currentCount: response.currentCount,
                  bestCount: response.bestCount,
                  lastEventAt: payload.occurredAt,
                } as GamificationStreak,
                badges: updatedBadges,
                nextBadgeProgress:
                  response.nextBadgeProgress || current.nextBadgeProgress,
              };
            });
          }
        },
      });
  }

  clearState(): void {
    this._gamificationState.set(null);
    this._loading.set(false);
    this._error.set(null);
  }
}
