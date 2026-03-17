export enum BadgeGroupCode {
  STREAK = "streak",
}

export enum PromptCode {
  STREAK_INVITE = "streak_invite",
}

export enum StreakEventSource {
  VIDEO = "video",
  AUDIO = "audio",
  ARTICLE = "article",
}

export enum StreakEventType {
  ENGAGEMENT_COMPLETE = "engagement_complete",
  ARTICLE_ENGAGEMENT_COMPLETE = "article_engagement_complete",
}

export enum StreakStateChangeReason {
  INTERACTION = "interaction",
  TIMER_FREEZE = "timer:freeze",
  TIMER_DANGER = "timer:danger",
  TIMER_LOST = "timer:lost",
  MANUAL = "manual",
}

export enum GamificationCardState {
  NEW = "new",
  ACTIVE = "active",
  FREEZE = "freeze",
  DANGER = "danger",
  LOST = "lost",
  COMPLETED = "completed",
}

export enum StreakState {
  NONE = "none",
  ACTIVE = "active",
  FREEZE = "freeze",
  DANGER = "danger",
  LOST = "lost",
  COMPLETED = "completed",
}

export enum UserBadgeSource {
  STREAK = "streak",
  MANUAL = "manual",
  ADMIN = "admin",
}

export enum GamificationBadgeStatus {
  EARNED = "earned",
  LOCKED = "locked",
  UPCOMING = "upcoming",
}
