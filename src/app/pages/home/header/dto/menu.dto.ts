export interface Menu {
  name:           string;
  menuCategories: MenuCategory[];
}

export interface MenuCategory {
  category: MenuCategoryItem;
}

export interface MenuCategoryItem {
  name: string;
  slug: string;
}
