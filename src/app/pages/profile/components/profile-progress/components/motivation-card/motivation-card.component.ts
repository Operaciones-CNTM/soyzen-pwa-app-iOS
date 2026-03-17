import { Component, input } from "@angular/core";
import { CommonModule } from "@angular/common";
import { GamificationNextBadgeProgress } from "@shared/interfaces/gamification.interface";
import { MatIconModule } from "@angular/material/icon";

@Component({
  selector: "app-motivation-card",
  standalone: true,
  imports: [CommonModule, MatIconModule],
  templateUrl: "./motivation-card.component.html",
  styleUrl: "./motivation-card.component.scss",
})
export class MotivationCardComponent {
  nextBadgeProgress = input<GamificationNextBadgeProgress>();
}
