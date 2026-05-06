import { Post } from "./post";

export enum SectionDetailType {
  RECENT = 'RECENT',
  SUBCATEGORY = 'SUBCATEGORY',
  TEXT = 'TEXT',
  IMAGETEXT = 'IMAGETEXT',
  POSTS = 'POSTS',
}

export interface SectionDetail {
  name:     string;
  icon:     string;
  color:    string;
  sections: Section[];
}

export interface Section {
  id:         number;
  name:       string;
  title:      null | string;
  color:      null | string;
  background: null | string;
  content:    null | string;
  image:      null | string;
  type:       SectionDetailType;
  posts:      Post[];
  subcategory?: Subcategory;
}

export interface Subcategory {
  id:   number;
  name: string;
}
