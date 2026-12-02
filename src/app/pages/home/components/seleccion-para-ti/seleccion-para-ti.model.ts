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
