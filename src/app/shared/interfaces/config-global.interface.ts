export interface ConfigGlobalDto {
  id?: number;
  type: TypeConfigGlobal;
  style: StyleConfigGlobal;
  value: string;
  active: boolean;
  days: number;
  reminderDay: number;
  description?: string;
}

export enum TypeConfigGlobal {
  TryAndBuy = 1,
  TermsAndConditions = 2,
  TermsAndConditionsTryAndBuy = 3,
  CookiePolicy = 4,
  PrivacyPolicy = 5,
  SubscriptionSignup = 6,
  SubscriptionCancel = 7,
}

export enum StyleConfigGlobal {
  days = 1,
  richTextEditor = 2,
  simpleText = 3,
}

export interface SubscriptionConfigResponse {
  config_global_id: number;
  country_id: number;
  type: number;
  title: string;
  subtitle: string;
  extra_content?: string;
  texts: SubscriptionText[];
  footer_content?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionText {
  id?: number;
  step_order: number;
  text: string;
  title?: string;
  description?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}
