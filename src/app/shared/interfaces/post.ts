
export interface Post {
  id:           number;
  title:        string;
  description:  string;
  duration:     string;
  orderSection: number;
  countLikes:   number;
  countViews:   number;
  likeMe:       boolean;
  category:     Category;
  subcategory:  Category;
  postType:     PostType;
  tier:         Category;
  feedbacks: Feedback[];
  user:         User;
  date:any;
  postDetail:   PostDetail;
  created_at : any;
  slug:string;
  prevSlug:string
  nextSlug:string
  /** Solo frontend: idioma del detalle que sirvió la API (header Content-Language). */
  servedLanguage?: string | null;
  /** Idioma resuelto por la API desde post_detail (Sprint 2). */
  resolvedLanguage?: string | null;
  /** `'auto'` cuando la versión servida es una traducción automática; ausente en las demás. */
  translationSource?: 'auto' | null;

}

/** Subset used in home/section cards. Only fields visible in cards — no media URLs or content. */
export interface PostDetailSummary {
  thumbnail: string;
  adsUrl:    string;
}

export interface PostSummary {
  id:         number;
  title:      string;
  slug:       string;
  duration:   string;
  created_at: any;
  postType:   PostType;
  postDetail: PostDetailSummary;
  user:       Pick<User, 'id' | 'firstname' | 'lastname' | 'image'>;
  category:   Category;
  subcategory:Category;
  tier:       Category;
  /** Idioma resuelto por la API desde post_detail (Sprint 2). */
  resolvedLanguage?: string | null;
  /** `'auto'` cuando la versión servida es una traducción automática; ausente en las demás. */
  translationSource?: 'auto' | null;
}


export interface Feedback {
  id:          number;
  title:       string;
  description: string;
  image:       string;
  created_at:  Date;
  updated_at:  Date;
}


export enum PostMediaType { video = 'video', audio = 'audio', blog = 'blog', ads = 'ads' };

export interface PostType {
  id:   number;
  name: PostMediaType;
}

export interface Category {
  id:          number;
  name:        string;
  description: string;
}

export interface PostDetail {
  id:          number;
  content:     string;
  videoUrl:    string;
  imageUrl:    string;
  audioUrl:    string;
  thumbnail:   string;
  coverMobile: string;
  coverWeb:    string;
  date:        string;
  adsUrl:      string;
}

export interface User {
  id:    number;
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
  image: string;
}
