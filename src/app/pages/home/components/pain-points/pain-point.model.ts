export interface PainPointTag {
  id: number;
  name: string;
}

export interface PainPoint {
  id: number;
  name: string;
  slug: string;
  description: string;
  subtext: string;
  icon: string | null;
  color: string;
  sort_order: number;
  tags?: PainPointTag[];
}

/** Sección Home suscriptor: punto de dolor + posts del carrusel (≥3). */
export interface PainPointHomeSection extends PainPoint {
  posts: PainPointHomePost[];
}

export interface PainPointHomePost {
  id: number;
  title: string;
  slug: string;
  duration?: string;
  created_at?: string | Date;
  postDetail?: { thumbnail?: string };
  postType?: { name?: string };
  tier?: { name?: string } | string;
  category?: { name?: string };
  subcategory?: { id?: number };
  resolvedLanguage?: string | null;
}
