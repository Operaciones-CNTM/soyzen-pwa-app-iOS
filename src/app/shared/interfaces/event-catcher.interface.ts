export enum PlatformEnum {
  DESKTOP = 'desktop',
  MOBILE = 'mobile',
  TABLET = 'tablet',
  TV = 'tv',
  CONSOLE = 'console',
  OTHER = 'other',
}

export type UserTier = 'invitado' | 'registrado' | 'suscrito' | 'unknown';

export interface IEventContext {
  browser: string;
  platform: PlatformEnum | string;
  os: string;
  screen_resolution?: string | null;
  location: string;
  ip_address_hashed: string;
  [key: string]: any;
}

export interface IEvent {
  event_type: string;
  event_name: string;
  timestamp: string;
  source: string;
  session_id: string;
  user_email?: string | null;
  phone_number?: string | null;
  anonymous_id?: string | null;
  context: IEventContext;
}

export interface IContentViewRequest {
  content_id: string;
  content_type: string;
  content_category: string;
  content_subcategory: string;
  content_title: string;
}

export interface IContentViewPayload {
  consolidated_user_id: string;
  user_tier: UserTier;
  content_id: string;
  content_type: string;
  content_category: string;
  content_subcategory: string;
  content_title: string;
}

export interface IProductSubscriptionIntentRequest {
  target_product_id: string;
  target_plan: string;
  page_referrer: string;
}

export interface IProductSubscriptionIntentPayload {
  user_id: string;
  target_product_id: string;
  target_plan: string;
  page_referrer: string;
}
