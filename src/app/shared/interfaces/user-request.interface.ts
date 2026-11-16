export interface UserRequest {
  data: UserAuth;
  support: Support;
}

export interface User {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  avatar: string;
}

export interface Support {
  url: string;
  text: string;
}

export interface UserAuth {
  id: number;
  email: string;
  phone: string;
  image: string;
  active: boolean;
  resetToken: null;
  resetTokenExpiration: null;
  created_at: Date;
  updated_at: Date;
  tier: Tier;
  roles: Tier[];
  token: string;
  programSlug: string;
  firstname: string;
  lastname: string;
  birthdate: string;
  gender: string;
  subscription_source?: string;
  hasCompletedOnboarding: boolean;
  /** Idioma guardado en la cuenta; `null` si la persona nunca eligió uno. */
  preferredLanguage?: string | null;
}

export interface Tier {
  id: number;
  name: string;
  description: string;
  active?: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface StripePayment {
  isSubscribed?: boolean;
  message?: string;
  payment_id?: number;
  subscription_id?: string;
  recurringInterval?: StripeRecurring;
  subscriptionExpiresAt?: string;
  stripe_status?: string;
  trial_days?: number;
  is_trial_active?: boolean;
  trial_end_date?: string;
  product_name?: string;
}

export enum StripeRecurring {
  DAY = "day",
  WEEK = "week",
  MONTH = "month",
  YEAR = "year",
}
