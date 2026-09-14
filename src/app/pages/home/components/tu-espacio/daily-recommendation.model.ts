export interface DailyRecommendation {
  id: number;
  title: string;
  slug: string;
  duration: string;
  postType: {
    id: number;
    name: string;
  };
  postDetail: {
    thumbnail: string;
  };
  category?: {
    id: number;
    name: string;
  };
}
