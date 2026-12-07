interface ForYouReference {
  id: number;
  name: string;
}

/** Tarjeta de `GET /recommendations/for-you`. */
export interface ForYouPost {
  id: number;
  title: string;
  slug: string;
  duration?: string | null;
  resolvedLanguage?: string | null;
  postType: ForYouReference;
  tier?: ForYouReference;
  category?: ForYouReference;
  subcategory?: ForYouReference;
  postDetail: { thumbnail: string };
  /** Motivo de la API de recomendación; null en el contenido de relleno. */
  reason: string | null;
}

/**
 * Outcome of `GET /recommendations/for-you`. It keeps "no content" (`loaded`
 * with an empty list) apart from "the request failed" (`error`), so a failure
 * is never reported as an empty section.
 */
export type ForYouResult =
  | { status: 'loading' }
  | { status: 'loaded'; posts: ForYouPost[] }
  | { status: 'error'; httpStatus: number };
