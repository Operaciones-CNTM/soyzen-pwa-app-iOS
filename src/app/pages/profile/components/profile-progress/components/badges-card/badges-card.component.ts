import { CUSTOM_ELEMENTS_SCHEMA, Component, input } from "@angular/core";

import {
  GamificationBadge,
  GamificationNextBadgeProgress,
} from "@shared/interfaces/gamification.interface";
import { MatIconModule } from "@angular/material/icon";
import {
  GamificationBadgeStatus,
  GamificationCardState,
} from "@shared/enums/gamification.enum";

@Component({
  selector: "app-badges-card",
  standalone: true,
  imports: [MatIconModule],
  templateUrl: "./badges-card.component.html",
  styleUrl: "./badges-card.component.scss",
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class BadgesCardComponent {
  state = input.required<GamificationCardState>();
  badgeCards = input.required<GamificationBadge[]>();
  nextBadgeProgress = input<GamificationNextBadgeProgress>();
  isCompletedBadges = input<boolean>(false);

  readonly GamificationBadgeStatus = GamificationBadgeStatus;

  get badgeColumns(): GamificationBadge[][] {
    const badges = [...this.badgeCards()].sort(
      (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
    );

    if (!badges.length) {
      return [];
    }

    const columns: GamificationBadge[][] = [];
    const half = Math.ceil(badges.length / 2);

    for (let i = 0; i < half; i++) {
      const col = [badges[i]];
      if (i + half < badges.length) {
        col.push(badges[i + half]);
      }
      columns.push(col);
    }

    return columns;
  }

  get completionMessage(): string {
    if (
      this.isCompletedBadges() ||
      this.state() === GamificationCardState.COMPLETED
    ) {
      return "Nuevos retos vienen en camino";
    }

    if (this.nextBadgeProgress()?.progressValue === 0) {
      return "Inicia tu racha y descubre tus primeras insignias";
    }

    const remaining: number = this.nextBadgeProgress()?.remaining || 0;
    return `Completa ${remaining} día${remaining === 1 ? "" : "s"} más para ganar tu insignia`;
  }

  handleImageError(event: Event): void {
    const target = event.target as HTMLImageElement;
    target.src = "assets/images/gamification/default-badge.webp";
  }
}
