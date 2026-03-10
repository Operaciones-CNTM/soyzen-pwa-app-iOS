import { CommonModule } from "@angular/common";
import { Component, OnInit, computed, inject } from "@angular/core";
import { StreakCardComponent } from "./components/streak-card/streak-card.component";
import { BadgesCardComponent } from "./components/badges-card/badges-card.component";
import { MotivationCardComponent } from "./components/motivation-card/motivation-card.component";
import { ProgressEmptyComponent } from "./components/progress-empty/progress-empty.component";
import { ProgressLoadingComponent } from "./components/progress-loading/progress-loading.component";
import {
  GAMIFICATION_BADGE_DEFINITIONS,
  GAMIFICATION_BADGES_TO_RENDER,
  GAMIFICATION_DEFAULT_MESSAGE,
  GAMIFICATION_EMPTY_STATE,
} from "@shared/constants/gamification.const";
import {
  GamificationBadge,
  GamificationBadgeCard,
  GamificationBadgeStatus,
} from "@shared/interfaces/gamification.interface";
import { GamificationService } from "@shared/services/gamification.service";
import { StreakState } from "@shared/enums/gamification.enum";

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

  readonly loading = this.gamificationService.loading;
  readonly error = this.gamificationService.error;
  readonly progress = this.gamificationService.progress;

  readonly emptyState = GAMIFICATION_EMPTY_STATE;

  readonly streakCount = computed(
    () => this.progress()?.streak?.currentCount ?? 0,
  );

  readonly streakState = computed(
    () => this.progress()?.streak?.state ?? StreakState.NONE,
  );

  readonly badgeCards = computed(() => {
    const progress = this.progress();

    if (!progress) {
      return this.buildDefaultBadgeCards();
    }

    return this.buildBadgeCards(
      progress.badges.obtained,
      progress.badges.locked,
      progress.badges.upcoming,
    );
  });

  readonly completionMessage = computed(() => {
    const progress = this.progress();

    if (!progress) {
      return GAMIFICATION_DEFAULT_MESSAGE;
    }

    if (progress.badges.message?.trim()) {
      return progress.badges.message;
    }

    const nextProgress = progress.badges.nextBadgeProgress;

    if (!nextProgress) {
      return GAMIFICATION_DEFAULT_MESSAGE;
    }

    return `Completa ${nextProgress.remaining} dia(s) mas para ganar ${nextProgress.code}.`;
  });

  ngOnInit(): void {
    this.gamificationService.loadProgress();
  }

  refresh(): void {
    this.gamificationService.refreshProgress();
  }

  isEarned(status: GamificationBadgeStatus): boolean {
    return status === "earned";
  }

  private buildDefaultBadgeCards(): GamificationBadgeCard[] {
    return GAMIFICATION_BADGE_DEFINITIONS.slice(
      0,
      GAMIFICATION_BADGES_TO_RENDER,
    ).map((definition) => ({
      code: definition.code,
      name: definition.name,
      description: definition.description,
      displayOrder: definition.displayOrder,
      status: "locked",
    }));
  }

  private buildBadgeCards(
    obtained: GamificationBadge[],
    locked: GamificationBadge[],
    upcoming: GamificationBadge[],
  ): GamificationBadgeCard[] {
    const obtainedMap = this.toMap(obtained, "earned");
    const lockedMap = this.toMap(locked, "locked");
    const upcomingMap = this.toMap(upcoming, "upcoming");

    const cards = GAMIFICATION_BADGE_DEFINITIONS.map((definition) => {
      const obtainedBadge = obtainedMap.get(definition.code);
      const lockedBadge = lockedMap.get(definition.code);
      const upcomingBadge = upcomingMap.get(definition.code);

      const match = obtainedBadge ?? lockedBadge ?? upcomingBadge;
      const status =
        (match?.status as GamificationBadgeStatus | undefined) ?? "locked";

      return {
        code: definition.code,
        name: match?.badge.name ?? definition.name,
        description: match?.badge.description ?? definition.description,
        displayOrder: match?.badge.displayOrder ?? definition.displayOrder,
        targetValue: match?.badge.targetValue,
        earnedAt: match?.badge.earnedAt,
        status,
      };
    });

    return cards
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .slice(0, GAMIFICATION_BADGES_TO_RENDER);
  }

  private toMap(
    badges: GamificationBadge[],
    status: GamificationBadgeStatus,
  ): Map<
    string,
    { badge: GamificationBadge; status: GamificationBadgeStatus }
  > {
    return new Map(badges.map((badge) => [badge.code, { badge, status }]));
  }
}
