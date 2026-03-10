import { HttpClient } from "@angular/common/http";
import { Injectable, computed, inject, signal } from "@angular/core";
import { GamificationProgressResponse } from "@shared/interfaces/gamification.interface";
import { environment } from "../../../environments/environment";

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

  loadProgress(force = false): void {
    if (!force && (this._loading() || this._progress())) {
      return;
    }

    this._loading.set(true);
    this._error.set(null);

    this.http
      .get<GamificationProgressResponse>(`${this.urlApi}/gamification/progress`)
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

  refreshProgress(): void {
    this.loadProgress(true);
  }

  clearState(): void {
    this._progress.set(null);
    this._loading.set(false);
    this._error.set(null);
  }
}
