import { Component, input } from "@angular/core";
import { CommonModule } from "@angular/common";

@Component({
  selector: "app-streak-card",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./streak-card.component.html",
  styleUrl: "./streak-card.component.scss",
})
export class StreakCardComponent {
  streakCount = input.required<number>();
  dailyActions = input.required<string[]>();
}
