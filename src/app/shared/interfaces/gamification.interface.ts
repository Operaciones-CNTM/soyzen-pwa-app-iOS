import { StreakState } from "@shared/enums/gamification.enum";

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
}

export interface GamificationNextBadgeProgress {
  code: string;
  progressValue: number;
  targetValue: number;
  remaining: number;
}

export interface GamificationBadges {
  obtained: GamificationBadge[];
  locked: GamificationBadge[];
  upcoming: GamificationBadge[];
  message?: string;
  nextBadgeProgress?: GamificationNextBadgeProgress;
}

export interface GamificationProgressResponse {
  streak: GamificationStreak;
  badges: GamificationBadges;
}

export type GamificationBadgeStatus = "earned" | "locked" | "upcoming";

export interface GamificationBadgeDefinition {
  code: string;
  name: string;
  description: string;
  displayOrder: number;
}

export interface GamificationBadgeCard {
  code: string;
  name: string;
  description: string;
  status: GamificationBadgeStatus;
  displayOrder: number;
  targetValue?: number;
  earnedAt?: string;
}

export interface GamificationHomeStateCard {
  image: string;
  message: string;
  invitation_message: string;
}
