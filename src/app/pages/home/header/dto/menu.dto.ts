export interface Menu {
  id:             string
  name:           string
  order:          number
  isActive:       boolean
  menuCategories: MenuCategory[]
}

export interface MenuCategory {
  id:       string
  order:    number
  isActive: boolean
  category: Category
}

export interface Category {
  id:           number
  name:         string
  description:  string
  show_to_user: boolean
  program_type: number
  slug:         string
  created_at:   string
  updated_at:   string
}