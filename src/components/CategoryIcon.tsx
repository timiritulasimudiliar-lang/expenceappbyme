import {
  BookOpen,
  Bus,
  Gamepad2,
  MoreHorizontal,
  ShoppingBag,
  Utensils,
} from 'lucide-react';
import { Category, CATEGORY_META } from '../types/expense';

interface CategoryIconProps {
  category: Category;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', { box: string; icon: string }> = {
  sm: { box: 'w-8 h-8 rounded-lg', icon: 'w-4 h-4' },
  md: { box: 'w-10 h-10 rounded-xl', icon: 'w-[18px] h-[18px]' },
  lg: { box: 'w-12 h-12 rounded-2xl', icon: 'w-5 h-5' },
};

export function CategoryIcon({ category, size = 'md' }: CategoryIconProps) {
  const meta = CATEGORY_META[category];
  const { box, icon } = SIZE_CLASSES[size];

  const renderGlyph = () => {
    switch (category) {
      case Category.Food:
        return <Utensils className={icon} strokeWidth={2} />;
      case Category.Travel:
        return <Bus className={icon} strokeWidth={2} />;
      case Category.Study:
        return <BookOpen className={icon} strokeWidth={2} />;
      case Category.Shopping:
        return <ShoppingBag className={icon} strokeWidth={2} />;
      case Category.Fun:
        return <Gamepad2 className={icon} strokeWidth={2} />;
      case Category.Other:
      default:
        return <MoreHorizontal className={icon} strokeWidth={2} />;
    }
  };

  return (
    <span
      className={`${box} inline-flex items-center justify-center shrink-0`}
      style={{ backgroundColor: meta.softBg, color: meta.textColor }}
      aria-hidden="true"
    >
      {renderGlyph()}
    </span>
  );
}
