import { useCallback, useEffect, useState } from 'react';
import { createSampleExpenses } from '../data/sampleExpenses';
import {
  CATEGORIES,
  DEFAULT_MONTHLY_BUDGET,
  type Category,
  type Expense,
} from '../types/expense';

const STORAGE_KEY_EXPENSES = 'expense_buddy_items_v1';
const STORAGE_KEY_BUDGET = 'expense_buddy_budget_v1';

function isValidExpense(item: unknown): item is Expense {
  if (!item || typeof item !== 'object') return false;
  const record = item as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.amount === 'number' &&
    Number.isFinite(record.amount) &&
    record.amount > 0 &&
    typeof record.category === 'string' &&
    CATEGORIES.includes(record.category as Category) &&
    typeof record.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(record.date) &&
    typeof record.description === 'string' &&
    typeof record.createdAt === 'number'
  );
}

function loadExpenses(): Expense[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_EXPENSES);
    if (raw === null) {
      return createSampleExpenses();
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const valid = parsed.filter(isValidExpense);
      return valid.length > 0 ? valid : createSampleExpenses();
    }
    return createSampleExpenses();
  } catch {
    return createSampleExpenses();
  }
}

function loadBudget(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_BUDGET);
    if (raw === null) return DEFAULT_MONTHLY_BUDGET;
    const num = Number(raw);
    if (Number.isFinite(num) && num >= 0) return num;
    return DEFAULT_MONTHLY_BUDGET;
  } catch {
    return DEFAULT_MONTHLY_BUDGET;
  }
}

export interface NewExpenseInput {
  amount: number;
  category: Category;
  date: string;
  description: string;
}

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>(() => loadExpenses());
  const [monthlyBudget, setMonthlyBudgetState] = useState<number>(() => loadBudget());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_EXPENSES, JSON.stringify(expenses));
    } catch {
      // Ignore quota/storage errors in restricted browsing modes
    }
  }, [expenses]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_BUDGET, String(monthlyBudget));
    } catch {
      // Ignore quota/storage errors
    }
  }, [monthlyBudget]);

  const addExpense = useCallback((input: NewExpenseInput): Expense => {
    const id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `exp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const created: Expense = {
      id,
      amount: Math.round(input.amount * 100) / 100,
      category: input.category,
      date: input.date,
      description: input.description.trim(),
      createdAt: Date.now(),
    };

    setExpenses((prev) => [created, ...prev]);
    return created;
  }, []);

  const appendExpenses = useCallback((items: Expense[]) => {
    if (items.length === 0) return;
    setExpenses((prev) => {
      const existingIds = new Set(prev.map((e) => e.id));
      const fresh = items.filter((item) => !existingIds.has(item.id));
      if (fresh.length === 0) return prev;
      return [...fresh, ...prev].sort((a, b) => b.createdAt - a.createdAt);
    });
  }, []);

  const deleteExpense = useCallback((id: string): Expense | null => {
    let removed: Expense | null = null;
    setExpenses((prev) => {
      const target = prev.find((e) => e.id === id) ?? null;
      removed = target;
      return prev.filter((e) => e.id !== id);
    });
    return removed;
  }, []);

  const restoreExpense = useCallback((expense: Expense) => {
    setExpenses((prev) => {
      if (prev.some((e) => e.id === expense.id)) return prev;
      return [expense, ...prev].sort((a, b) => b.createdAt - a.createdAt);
    });
  }, []);

  const setMonthlyBudget = useCallback((amount: number) => {
    if (!Number.isFinite(amount) || amount < 0) return;
    setMonthlyBudgetState(Math.round(amount));
  }, []);

  const resetToSampleData = useCallback(() => {
    setExpenses(createSampleExpenses());
    setMonthlyBudgetState(DEFAULT_MONTHLY_BUDGET);
  }, []);

  const clearAllExpenses = useCallback(() => {
    setExpenses([]);
  }, []);

  return {
    expenses,
    monthlyBudget,
    addExpense,
    appendExpenses,
    deleteExpense,
    restoreExpense,
    setMonthlyBudget,
    resetToSampleData,
    clearAllExpenses,
  };
}
