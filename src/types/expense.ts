export enum Category {
  Food = 'Food',
  Travel = 'Travel',
  Study = 'Study',
  Shopping = 'Shopping',
  Fun = 'Fun',
  Other = 'Other',
}

export enum SortOption {
  Newest = 'newest',
  Oldest = 'oldest',
  Highest = 'highest',
  Lowest = 'lowest',
}

export interface Expense {
  id: string;
  amount: number;
  category: Category;
  date: string; // YYYY-MM-DD
  description: string;
  createdAt: number;
}

export interface CategoryMeta {
  label: string;
  color: string;
  softBg: string;
  textColor: string;
  ringColor: string;
  placeholder: string;
}

export const CATEGORIES: Category[] = [
  Category.Food,
  Category.Travel,
  Category.Study,
  Category.Shopping,
  Category.Fun,
  Category.Other,
];

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  [Category.Food]: {
    label: 'Food',
    color: '#EA580C',
    softBg: '#FFF1E6',
    textColor: '#C2410C',
    ringColor: '#FDBA74',
    placeholder: 'e.g. Canteen chai & samosa',
  },
  [Category.Travel]: {
    label: 'Travel',
    color: '#0D9488',
    softBg: '#E6FAF8',
    textColor: '#0F766E',
    ringColor: '#5EEAD4',
    placeholder: 'e.g. Metro card recharge',
  },
  [Category.Study]: {
    label: 'Study',
    color: '#2563EB',
    softBg: '#EBF2FF',
    textColor: '#1D4ED8',
    ringColor: '#93C5FD',
    placeholder: 'e.g. Lab manual printouts',
  },
  [Category.Shopping]: {
    label: 'Shopping',
    color: '#DB2777',
    softBg: '#FDF0F6',
    textColor: '#BE185D',
    ringColor: '#F9A8D4',
    placeholder: 'e.g. Phone charger cable',
  },
  [Category.Fun]: {
    label: 'Fun',
    color: '#D97706',
    softBg: '#FEF6E4',
    textColor: '#B45309',
    ringColor: '#FCD34D',
    placeholder: 'e.g. Movie night with friends',
  },
  [Category.Other]: {
    label: 'Other',
    color: '#4F46E5',
    softBg: '#EEF0FF',
    textColor: '#4338CA',
    ringColor: '#A5B4FC',
    placeholder: 'e.g. Hostel laundry fee',
  },
};

export const DEFAULT_MONTHLY_BUDGET = 6500;
