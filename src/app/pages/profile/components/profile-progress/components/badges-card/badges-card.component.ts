import { Component, input } from "@angular/core";
import { CommonModule } from "@angular/common";
import { GamificationBadgeCard, GamificationBadgeStatus } from "@shared/interfaces/gamification.interface";

@Component({
  selector: "app-badges-card",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./badges-card.component.html",
  styleUrl: "./badges-card.component.scss",
})
export class BadgesCardComponent {
  badgeCards = input.required<GamificationBadgeCard[]>();
  completionMessage = input.required<string>();

  isEarned(status: GamificationBadgeStatus): boolean {
    return status === "earned";
  }
}
