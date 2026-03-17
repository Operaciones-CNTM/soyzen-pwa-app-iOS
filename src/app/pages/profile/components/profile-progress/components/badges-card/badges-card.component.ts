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
  private static readonly DESKTOP_PAGE_SIZE = 6;
  private static readonly MOBILE_PAGE_SIZE = 6;
  state = input.required<GamificationCardState>();
  badgeCards = input.required<GamificationBadge[]>();
  nextBadgeProgress = input<GamificationNextBadgeProgress>();

  readonly GamificationBadgeStatus = GamificationBadgeStatus;

  get desktopBadgePages(): GamificationBadge[][] {
    return this.chunkBadges(BadgesCardComponent.DESKTOP_PAGE_SIZE);
  }

  get mobileBadgePages(): GamificationBadge[][] {
    return this.chunkBadges(BadgesCardComponent.MOBILE_PAGE_SIZE);
  }

  get completionMessage(): string {
    if (this.nextBadgeProgress()?.progressValue === 0) {
      return "Inicia tu racha y descubre tus primeras insignias";
    }

    if (this.state() === GamificationCardState.COMPLETED) {
      return "Nuevos retos vienen en camino";
    }

    const remaining: number = this.nextBadgeProgress()?.remaining || 0;
    return `Completa ${remaining} día${remaining === 1 ? "" : "s"} más para ganar tu insignia`;
  }

  handleImageError(event: Event): void {
    const target = event.target as HTMLImageElement;
    target.src = "assets/images/gamification/default-badge.webp";
  }

  private chunkBadges(pageSize: number): GamificationBadge[][] {
    const badges = [...this.badgeCards()].sort(
      (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
    );

    if (!badges.length) {
      return [];
    }

    const pages: GamificationBadge[][] = [];
    for (let index = 0; index < badges.length; index += pageSize) {
      pages.push(badges.slice(index, index + pageSize));
    }

    return pages;
  }
}
