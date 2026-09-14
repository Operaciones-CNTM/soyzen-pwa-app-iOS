import { Component, computed, inject, input } from "@angular/core";
import { Router } from "@angular/router";
import { CommonModule } from "@angular/common";
import { MatIconModule } from "@angular/material/icon";
import { GamificationCardState } from "@shared/enums/gamification.enum";
import { GAMIFICATION_HOME_STATE } from "@shared/constants/gamification.const";
import { AuthService } from "@shared/services/auth.service";

export type StreakStatusCardVariant = "default" | "tu-espacio";

@Component({
  selector: "app-streak-status-card",
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: "./streak-status-card.component.html",
  styleUrl: "./streak-status-card.component.scss",
})
export class StreakStatusCardComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  streakCount = input.required<number>();
  state = input.required<GamificationCardState>();
  /** `tu-espacio`: layout Figma 1453:1567 / 1453:1568 (sin saludo interno). */
  variant = input<StreakStatusCardVariant>("default");

  readonly isTuEspacio = computed(() => this.variant() === "tu-espacio");

  userName = computed(() => {
    const authData = this.authService.authData();
    return authData.userAuth?.firstname || localStorage.getItem("name") || "";
  });

  stateData = computed(() => {
    const currentState = this.state()?.toLowerCase() as GamificationCardState;
    return (
      GAMIFICATION_HOME_STATE[currentState] ||
      GAMIFICATION_HOME_STATE[GamificationCardState.NEW]
    );
  });

  /** Figma 1453:1572 — mensaje en 2 líneas (frase + continuación). */
  readonly tuEspacioMessage = computed(() => {
    const text = (this.stateData().message || "").trim();
    if (!text) {
      return "";
    }
    const match = text.match(/^(.+?[.!?])\s+(.+)$/);
    if (match) {
      return `${match[1]}\n${match[2]}`;
    }
    return text;
  });

  get greeting(): string {
    const name = this.userName();
    return name ? `Hola, ${name}` : "Hola";
  }

  goToProfile(): void {
    void this.router.navigate(["/profile"], {
      queryParams: { tab: "progreso" },
    });
  }
}
