import { OnboardingStepReference } from './onboarding-step-reference.enum';

export interface OnboardingStepMetadata {
  title?: string;
  subtitle?: string;
  subtitle_2?: string;
  input_label?: string;
  placeholder?: string;
  input_placeholder?: string;
  card_title?: string;
  card_text?: string;
  card_input_label?: string;
  card_input_placeholder?: string;
  card_input_helper?: string;
  // Campos específicos para el paso de conclusión / CTA
  card_title_try_and_buy?: string;
  card_text_try_and_buy?: string;
  button_try_and_buy?: string;
  button_home_try_and_buy?: string;
  button_home?: string;
  next_button_text?: string;
  previous_button_text?: string;
  regex?: string;
  // Placeholders: $name, $email, $comment, etc.
  [key: string]: unknown;
}

export interface OnboardingStep {
  id: number;
  order: number | null;
  reference: OnboardingStepReference;
  name: string;
  isRequired: boolean;
  isFinalQuestion: boolean;
  active: boolean;
  metadata: OnboardingStepMetadata;
}

export interface OnboardingOption {
  id: number;
  stepId: number;
  name: string;
  order: number;
  active: boolean;
  programId?: number | null;
}

export interface OnboardingStepResponse {
  textValue?: string | null;
  numericValue?: number | null;
  optionId?: number | null;
  optionIds?: number[];
}

export type OnboardingResponsesMap = Record<string, OnboardingStepResponse>;

export interface OnboardingProgress {
  stepsSeen: number;
  percentage: number;
}

export interface OnboardingStartResponse {
  onboardingId: number;
  uuidSession: string;
  state: string;
  totalStepsEstimated: number;
  isAuthenticated: boolean;
}

export interface OnboardingStepsResponse {
  onboardingId: number;
  uuidSession: string;
  totalStepsEstimated: number;
  progress: OnboardingProgress;
  steps: OnboardingStep[];
  optionsByStep: Record<string, OnboardingOption[]>;
  responses: OnboardingResponsesMap;
}

export interface OnboardingProgramSummary {
  id: number;
  name: string;
  resourceUrl: string;
  comment: string;
}

export interface OnboardingCompleteResponse {
  onboardingId: number;
  name: string;
  email: string;
  program?: OnboardingProgramSummary | null;
}

export interface OnboardingNavigation {
  index: number;
  total: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export interface OnboardingCurrentStepResponse {
  onboardingId: number;
  uuidSession: string;
  totalStepsEstimated: number;
  progress: OnboardingProgress;
  step: OnboardingStep;
  options: OnboardingOption[];
  response: OnboardingStepResponse | null;
  navigation: OnboardingNavigation;
}
