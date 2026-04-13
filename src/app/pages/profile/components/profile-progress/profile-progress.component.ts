import { CommonModule } from "@angular/common";
import { Component, OnInit, computed, inject } from "@angular/core";
import { StreakCardComponent } from "./components/streak-card/streak-card.component";
import { BadgesCardComponent } from "./components/badges-card/badges-card.component";
import { MotivationCardComponent } from "./components/motivation-card/motivation-card.component";
import { ProgressEmptyComponent } from "./components/progress-empty/progress-empty.component";
import { ProgressLoadingComponent } from "./components/progress-loading/progress-loading.component";
import { GAMIFICATION_EMPTY_STATE } from "@shared/constants/gamification.const";
import { GamificationService } from "@shared/services/gamification.service";
import {
  GamificationBadgeStatus,
  GamificationCardState,
} from "@shared/enums/gamification.enum";
import { LocationService } from "@shared/services/location.service";

@Component({
  selector: "app-profile-progress",
  standalone: true,
  imports: [
    CommonModule,
    StreakCardComponent,
    BadgesCardComponent,
    MotivationCardComponent,
    ProgressEmptyComponent,
    ProgressLoadingComponent,
  ],
  templateUrl: "./profile-progress.component.html",
  styleUrl: "./profile-progress.component.scss",
})
export class ProfileProgressComponent implements OnInit {
  private readonly gamificationService = inject(GamificationService);
  private readonly locationService = inject(LocationService);
  readonly loading = this.gamificationService.loading;
  readonly error = this.gamificationService.error;
  readonly gamificationState = this.gamificationService.gamificationState;

  readonly emptyState = GAMIFICATION_EMPTY_STATE;

  readonly streakCount = computed(
    () => this.gamificationState()?.streak?.currentCount ?? 0,
  );

  readonly gamificationCardState = computed(
    () => this.gamificationState()?.cardState ?? GamificationCardState.NEW,
  );

  readonly badgeCards = computed(() => {
    const state = this.gamificationState();

    if (!state) {
      return [];
    }

    return state.badges ?? [];
  });

  readonly nextBadgeProgress = computed(
    () => this.gamificationState()?.nextBadgeProgress,
  );

  readonly isCompletedBadges = computed(
    () => this.gamificationState()?.isCompletedBadges ?? false,
  );

  ngOnInit(): void {
    const countryCode = this.locationService.countryCodeValue || "VE";
    this.gamificationService.loadProgress(false, countryCode);
  }

  refresh(): void {
    const countryCode = this.locationService.countryCodeValue || "VE";
    this.gamificationService.refreshProgress(countryCode);
  }

  isEarned(status: GamificationBadgeStatus): boolean {
    return status === GamificationBadgeStatus.EARNED;
  }
}
