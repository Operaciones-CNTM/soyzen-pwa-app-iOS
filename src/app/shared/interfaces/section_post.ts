import { PostSummary } from "./post";

export interface SectionPost {
  id:          number;
  name:        string;
  description?: string;
  background:  null | string;
  hasAds?:      boolean;
  adsMobile?:   any;
  ads?:         any;
  url_ads?:     string;
  posts:       PostSummary[];
  collaborators?:Collaborators[];
  type: number;
  textColor?: string;
  category:any;
}

export interface Collaborators {
  id?:          number;
  firstname?:  string;
  lastname?:   string;
  email?: string;
  phone?:string;
  image?:    any;
  category?:any;


}
