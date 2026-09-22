import { IOnboardingAnswer } from '@shared/interfaces/event-catcher.interface';
import {
  OnboardingOption,
  OnboardingStep,
  OnboardingStepResponse,
} from '../models/onboarding-step.model';
import { OnboardingStepReference } from '../models/onboarding-step-reference.enum';

export const SOYZEN_ONBOARDING_QUESTIONNAIRE_ID = 'soyzen_onboarding_v1';

type QuestionTaxonomy = {
  question_id: string;
  category: string;
  subcategory: string | null;
  answer_type: IOnboardingAnswer['answer_type'];
};

const NON_ANSWER_REFERENCES = new Set<OnboardingStepReference>([
  OnboardingStepReference.WELCOME,
  OnboardingStepReference.INFO,
  OnboardingStepReference.INFO_SELECT,
  OnboardingStepReference.CONCLUSION,
]);

/**
 * Maps a submitted onboarding step into a DWH answer object.
 * Returns null for informational steps that are not questionnaire answers.
 */
export function mapStepToOnboardingAnswer(
  step: OnboardingStep,
  payload: OnboardingStepResponse | Record<string, unknown>,
  options: OnboardingOption[] = []
): IOnboardingAnswer | null {
  if (NON_ANSWER_REFERENCES.has(step.reference)) {
    return null;
  }

  const taxonomy = resolveTaxonomy(step);
  if (!taxonomy) {
    return null;
  }

  const answerValue = resolveAnswerValue(step.reference, payload, options);
  if (answerValue === null) {
    return null;
  }

  return {
    question_id: taxonomy.question_id,
    category: taxonomy.category,
    subcategory: taxonomy.subcategory,
    question_text: resolveQuestionText(step),
    answer_type: taxonomy.answer_type,
    answer_value: answerValue,
  };
}

function resolveTaxonomy(step: OnboardingStep): QuestionTaxonomy | null {
  const name = (step.name || '').toLowerCase();
  const title = String(step.metadata?.title || '').toLowerCase();

  switch (step.reference) {
    case OnboardingStepReference.INPUT_NAME:
      return {
        question_id: 'name',
        category: 'Datos personales',
        subcategory: 'Nombre',
        answer_type: 'free_text',
      };
    case OnboardingStepReference.INPUT_EMAIL:
    case OnboardingStepReference.INFO_INPUT_EMAIL:
      return {
        question_id: 'email',
        category: 'Datos personales',
        subcategory: 'Email',
        answer_type: 'free_text',
      };
    case OnboardingStepReference.MULTI_SELECT:
      return {
        question_id: 'goals',
        category: 'Objetivos y metas',
        subcategory: 'Meta principal',
        answer_type: 'multi_select',
      };
    case OnboardingStepReference.SINGLE_SELECT:
      if (name.includes('emocional') || title.includes('sientes')) {
        return {
          question_id: 'emotional_state',
          category: 'Estado emocional',
          subcategory: null,
          answer_type: 'single_select',
        };
      }
      if (name.includes('momento') || title.includes('momento del día')) {
        return {
          question_id: 'preferred_time_of_day',
          category: 'Preferencias',
          subcategory: 'Momento del día',
          answer_type: 'single_select',
        };
      }
      if (name.includes('tiempo') || title.includes('tiempo tienes')) {
        return {
          question_id: 'available_time',
          category: 'Preferencias',
          subcategory: 'Tiempo disponible',
          answer_type: 'single_select',
        };
      }
      return {
        question_id: `step_${step.id}`,
        category: 'Preferencias',
        subcategory: step.name ?? null,
        answer_type: 'single_select',
      };
    default:
      return null;
  }
}

function resolveQuestionText(step: OnboardingStep): string {
  const metadata = step.metadata || {};
  const candidates = [
    metadata.input_label,
    metadata.card_input_label,
    metadata.title,
    step.name,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate.trim();
    }
  }
  return step.reference;
}

function resolveAnswerValue(
  reference: OnboardingStepReference,
  payload: OnboardingStepResponse | Record<string, unknown>,
  options: OnboardingOption[]
): string | number | string[] | null {
  const textValue =
    typeof (payload as OnboardingStepResponse).textValue === 'string'
      ? (payload as OnboardingStepResponse).textValue!.trim()
      : null;

  if (
    reference === OnboardingStepReference.INPUT_NAME ||
    reference === OnboardingStepReference.INPUT_EMAIL ||
    reference === OnboardingStepReference.INFO_INPUT_EMAIL
  ) {
    return textValue || null;
  }

  if (reference === OnboardingStepReference.MULTI_SELECT) {
    const optionIds = Array.isArray((payload as OnboardingStepResponse).optionIds)
      ? (payload as OnboardingStepResponse).optionIds!
      : [];
    if (!optionIds.length) return null;
    return optionIds.map((id) => slugifyOptionLabel(findOptionName(options, id)));
  }

  if (reference === OnboardingStepReference.SINGLE_SELECT) {
    const optionId = (payload as OnboardingStepResponse).optionId;
    if (typeof optionId !== 'number') return null;
    return slugifyOptionLabel(findOptionName(options, optionId));
  }

  const numericValue = (payload as OnboardingStepResponse).numericValue;
  if (typeof numericValue === 'number') {
    return numericValue;
  }

  return null;
}

function findOptionName(options: OnboardingOption[], optionId: number): string {
  return options.find((option) => option.id === optionId)?.name ?? String(optionId);
}

/** Normalizes option labels into stable DWH-friendly slugs (e.g. "Estresado/a" → "estresado_a"). */
export function slugifyOptionLabel(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}
