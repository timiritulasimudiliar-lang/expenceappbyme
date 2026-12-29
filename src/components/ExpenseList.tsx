import { useMemo } from 'react';
import {
  Download,
  ReceiptText,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  SortOption,
  type Category,
  type Expense,
} from '../types/expense';
import {
  formatDateHeading,
  formatINR,
  formatShortDate,
} from '../utils/format';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseListProps {
  expenses: Expense[];
  totalCountInMonth: number;
  selectedCategory: Category | 'All';
  onSelectCategory: (cat: Category | 'All') => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  onDelete: (id: string) => void;
  onExportCSV: () => void;
  onOpenAdd: () => void;
}

export function ExpenseList({
  expenses,
  totalCountInMonth,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  onDelete,
  onExportCSV,
  onOpenAdd,
}: ExpenseListProps) {
  const filteredTotal = useMemo(
    () => expenses.reduce((sum, item) => sum + item.amount, 0),
    [expenses]
  );

  // Group rows by date when sorting chronologically
  const isDateSorted =
    sortBy === SortOption.Newest || sortBy === SortOption.Oldest;

  const groupedByDate = useMemo(() => {
    if (!isDateSorted) return null;
    const map = new Map<string, Expense[]>();
    for (const exp of expenses) {
      const group = map.get(exp.date);
      if (group) {
        group.push(exp);
      } else {
        map.set(exp.date, [exp]);
      }
    }
    return Array.from(map.entries());
  }, [expenses, isDateSorted]);

  const hasFilters = selectedCategory !== 'All' || searchQuery.trim().length > 0;

  const renderRow = (expense: Expense) => (
    <li
      key={expense.id}
      className="flex items-center justify-between gap-3 py-3 px-2 -mx-2 rounded-xl hover:bg-slate-50/90 transition-colors group"
    >
      <div className="flex items-center gap-3 min-w-0">
        <CategoryIcon category={expense.category} size="md" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900 truncate">
            {expense.description}
          </p>
          <p className="text-xs text-slate-500 mt-0.5 truncate">
            <span>{expense.category}</span>
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            <span className="tabular-nums">{formatShortDate(expense.date)}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <span className="text-sm sm:text-[15px] font-bold text-slate-900 tabular-nums whitespace-nowrap">
          {formatINR(expense.amount)}
        </span>
        <button
          type="button"
          onClick={() => onDelete(expense.id)}
          aria-label={`Delete ${expense.description} (${formatINR(expense.amount)})`}
          className="w-10 h-10 sm:w-9 sm:h-9 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-red-500"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </li>
  );

  return (
    <section
      id="expenses"
      aria-label="Expense list"
      className="bg-white rounded-3xl p-5 sm:p-6 shadow-[0_2px_16px_rgba(15,23,42,0.05)]"
    >
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-display">
            Expenses
          </h2>
          <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
            {expenses.length} {expenses.length === 1 ? 'item' : 'items'}
            {expenses.length > 0 && ` · ${formatINR(filteredTotal)}`}
          </p>
        </div>

        <button
          type="button"
          onClick={onExportCSV}
          disabled={expenses.length === 0}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV
        </button>
      </div>

      {/* Interactive search + sort controls */}
      <div className="flex flex-col sm:flex-row gap-2.5 mb-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search canteen, metro, printouts..."
            aria-label="Search expenses"
            className="w-full h-10 pl-10 pr-9 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-slate-700 absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <label className="sr-only" htmlFor="sort-expenses">
          Sort expenses
        </label>
        <select
          id="sort-expenses"
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
          className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 cursor-pointer shrink-0"
        >
          <option value={SortOption.Newest}>Newest first</option>
          <option value={SortOption.Oldest}>Oldest first</option>
          <option value={SortOption.Highest}>Highest amount</option>
          <option value={SortOption.Lowest}>Lowest amount</option>
        </select>
      </div>

      {/* Category filter buttons */}
      <div
        role="group"
        aria-label="Filter expenses by category"
        className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 mb-3 -mx-1 px-1"
      >
        {(['All', ...CATEGORIES] as const).map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              aria-pressed={active}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Empty states */}
      {expenses.length === 0 ? (
        <div className="py-12 px-4 text-center border-t border-slate-100">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 inline-flex items-center justify-center mb-3">
            <ReceiptText className="w-6 h-6" />
          </div>
          {totalCountInMonth === 0 ? (
            <>
              <h3 className="text-base font-bold text-slate-900 font-display">
                No expenses this month yet
              </h3>
              <p className="text-sm text-slate-500 mt-1 max-w-xs mx-auto">
                Log your first tea, auto ride, or textbook spend to start tracking your pocket money.
              </p>
              <button
                type="button"
                onClick={onOpenAdd}
                className="mt-4 min-h-[42px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Add first expense
              </button>
            </>
          ) : (
            <>
              <h3 className="text-base font-bold text-slate-900 font-display">
                No matching expenses
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Try another keyword or clear your active filter.
              </p>
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('All');
                    onSearchChange('');
                  }}
                  className="mt-4 min-h-[40px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition-colors cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </>
          )}
        </div>
      ) : groupedByDate ? (
        <div className="space-y-5 border-t border-slate-100 pt-4">
          {groupedByDate.map(([dateKey, items]) => {
            const daySum = items.reduce((s, e) => s + e.amount, 0);
            return (
              <div key={dateKey}>
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
                  <span>{formatDateHeading(dateKey)}</span>
                  <span className="tabular-nums">{formatINR(daySum)}</span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {items.map(renderRow)}
                </ul>
              </div>
            );
          })}
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
          {expenses.map(renderRow)}
        </ul>
      )}
    </section>
  );
}
