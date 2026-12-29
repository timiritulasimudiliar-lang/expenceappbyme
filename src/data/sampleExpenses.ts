import { Category, type Expense } from '../types/expense';
import { getTodayISO } from '../utils/format';

export function createSampleExpenses(): Expense[] {
  const today = getTodayISO();
  const now = Date.now();

  return [
    {
      id: 'sample-snacks',
      amount: 120,
      category: Category.Food,
      date: today,
      description: 'Snacks',
      createdAt: now,
    },
    {
      id: 'sample-metro',
      amount: 80,
      category: Category.Travel,
      date: today,
      description: 'Metro',
      createdAt: now - 1000,
    },
    {
      id: 'sample-books',
      amount: 250,
      category: Category.Study,
      date: today,
      description: 'Books',
      createdAt: now - 2000,
    },
  ];
}
