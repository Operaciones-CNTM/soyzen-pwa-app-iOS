import {
  GamificationBadgeStatus,
  GamificationCardState,
  StreakState,
} from "@shared/enums/gamification.enum";

export interface GamificationStreak {
  track?: string;
  state: StreakState;
  currentCount: number;
  bestCount: number;
  lastEventAt?: string;
  countdownSeconds?: number;
}

export interface GamificationBadge {
  code: string;
  earnedAt?: string;
  targetValue?: number;
  isUpcoming?: boolean;
  name?: string;
  description?: string;
  iconUrl?: string;
  displayOrder?: number;
  status: GamificationBadgeStatus;
}

export interface GamificationNextBadgeProgress {
  code: string;
  progressValue: number;
  targetValue: number;
  remaining: number;
}

export interface GamificationInvite {
  show: boolean;
  snoozeUntil?: Date;
}

export interface GamificationState {
  cardState: GamificationCardState;
  streak: GamificationStreak | null;
  badges?: GamificationBadge[];
  invite: GamificationInvite;
  nextBadgeProgress?: GamificationNextBadgeProgress;
  isCompletedBadges?: boolean;
}

export type GamificationProgressResponse = GamificationState;

export interface GamificationHomeResponse {
  cardState: GamificationCardState;
  streak: GamificationStreak | null;
  invite: GamificationInvite;
}

export interface GamificationBadgeDefinition {
  code: string;
  name: string;
  description: string;
  displayOrder: number;
}

export interface GamificationHomeStateCard {
  image: string;
  message: string;
  invitation_message: string;
}

export interface GamificationEvent {
  badgeGroup: string;
  type: string;
  contentType: string;
  contentId: string;
  occurredAt: string;
  metrics: {
    duration?: number;
    currentTime?: number;
    scrollDepth?: number;
    timeOnPage?: number;
  };
}

export interface GamificationEventResponse {
  accepted: boolean;
  streakState: StreakState;
  currentCount: number;
  bestCount: number;
  dayBucket: string;
  earnedBadges: GamificationBadge[];
  nextBadgeProgress?: GamificationNextBadgeProgress;
}
