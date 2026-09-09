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
