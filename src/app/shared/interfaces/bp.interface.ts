export interface BpLandingContent {
  textoPrincipal?: string;
  textoSecundario1?: string;
  textoSecundario2?: string;
}

export interface BpAsset {
  id: number;
  path: string;
  alt?: string;
  position: number;
  url?: string;
}

export interface BpLanding {
  id: number;
  title: string | null;
  content: BpLandingContent;
  active: boolean;
  validFrom: string | null;
  validTo: string | null;
  assets: BpAsset[];
}

export interface BpResolveResponse {
  exists: boolean;
  id?: number;
  code?: string;
  name?: string;
  active?: boolean;
  hasLanding?: boolean;
  landing?: BpLanding | null;
}
