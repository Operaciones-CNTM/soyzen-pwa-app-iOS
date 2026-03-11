import {
  GamificationBadgeStatus,
  GamificationCardState,
  StreakState,
} from "@shared/enums/gamification.enum";

export interface GamificationStreak {
  track: string;
  state: StreakState;
  currentCount: number;
  bestCount: number;
  lastEventAt?: string;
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

export interface GamificationProgressResponse {
  cardState: GamificationCardState;
  streak: GamificationStreak;
  badges: GamificationBadge[];
  invitate: GamificationInvite;
  nextBadgeProgress?: GamificationNextBadgeProgress;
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
