import { Component, input } from "@angular/core";

import {
  GamificationBadge,
  GamificationNextBadgeProgress,
} from "@shared/interfaces/gamification.interface";
import { MatIconModule } from "@angular/material/icon";
import {
  GamificationBadgeStatus,
  StreakState,
} from "@shared/enums/gamification.enum";

@Component({
  selector: "app-badges-card",
  standalone: true,
  imports: [MatIconModule],
  templateUrl: "./badges-card.component.html",
  styleUrl: "./badges-card.component.scss",
})
export class BadgesCardComponent {
  streakState = input.required<StreakState>();
  badgeCards = input.required<GamificationBadge[]>();
  nextBadgeProgress = input<GamificationNextBadgeProgress>();

  readonly GamificationBadgeStatus = GamificationBadgeStatus;

  get completionMessage(): string {
    if (this.nextBadgeProgress()?.progressValue === 0) {
      return "Inicia tu racha y descubre tus primeras insignias";
    }

    if (this.streakState() === StreakState.COMPLETED) {
      return "Nuevos retos vienen en camino";
    }

    const remaining: number = this.nextBadgeProgress()?.remaining || 0;
    return `Completa ${remaining} día${remaining === 1 ? "" : "s"} más para ganar tu insignia`;
  }

  handleImageError(event: Event): void {
    const target = event.target as HTMLImageElement;
    target.src = "assets/images/gamification/default-badge.webp";
  }
}
