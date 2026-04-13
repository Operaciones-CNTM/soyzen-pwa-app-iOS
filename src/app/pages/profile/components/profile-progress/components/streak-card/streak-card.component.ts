import { Component, input } from "@angular/core";
import { CommonModule } from "@angular/common";
import { GamificationCardState } from "@shared/enums/gamification.enum";
import {
  GAMIFICATION_DAILY_ACTIONS,
  GAMIFICATION_PROGRESS_STATE_IMAGES,
} from "@shared/constants/gamification.const";
import { MatIconModule } from "@angular/material/icon";
import { MatTooltipModule } from "@angular/material/tooltip";

@Component({
  selector: "app-streak-card",
  standalone: true,
  imports: [CommonModule, MatIconModule, MatTooltipModule],
  templateUrl: "./streak-card.component.html",
  styleUrl: "./streak-card.component.scss",
})
export class StreakCardComponent {
  streakCount = input.required<number>();
  state = input.required<GamificationCardState>();
  dailyActions = input<string[]>(GAMIFICATION_DAILY_ACTIONS);
  stateImages = input<Record<GamificationCardState, string>>(
    GAMIFICATION_PROGRESS_STATE_IMAGES,
  );

  get streakAvatar(): string {
    const currentState = this.state()?.toLowerCase() as GamificationCardState;
    return this.stateImages()[currentState] || this.stateImages()[GamificationCardState.NEW];
  }
}
