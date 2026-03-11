import { Component, input } from "@angular/core";
import { CommonModule } from "@angular/common";
import { GamificationNextBadgeProgress } from "@shared/interfaces/gamification.interface";

@Component({
  selector: "app-motivation-card",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./motivation-card.component.html",
  styleUrl: "./motivation-card.component.scss",
})
export class MotivationCardComponent {
  nextBadgeProgress = input<GamificationNextBadgeProgress>();
}
