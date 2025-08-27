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
}

export enum StyleConfigGlobal {
  days = 1,
  richTextEditor = 2,
  simpleText = 3,
}