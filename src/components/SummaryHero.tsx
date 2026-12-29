import { useState, type FormEvent } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  X,
} from 'lucide-react';
import {
  CATEGORY_META,
  type Category,
} from '../types/expense';
import {
  formatINR,
  formatMonthLabel,
  getCurrentMonthKey,
  getElapsedDaysInMonth,
} from '../utils/format';

interface SummaryHeroProps {
  selectedMonth: string;
  onShiftMonth: (delta: number) => void;
  totalSpent: number;
  monthlyBudget: number;
  onUpdateBudget: (newBudget: number) => void;
  expenseCount: number;
  todaySpent: number;
  topCategory: { category: Category; amount: number } | null;
}

export function SummaryHero({
  selectedMonth,
  onShiftMonth,
  totalSpent,
  monthlyBudget,
  onUpdateBudget,
  expenseCount,
  todaySpent,
  topCategory,
}: SummaryHeroProps) {
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(String(monthlyBudget));

  const isCurrentMonth = selectedMonth === getCurrentMonthKey();
  const elapsedDays = getElapsedDaysInMonth(selectedMonth);
  const dailyAvg = expenseCount > 0 ? totalSpent / elapsedDays : 0;

  const hasBudget = monthlyBudget > 0;
  const remaining = monthlyBudget - totalSpent;
  const progressPct = hasBudget
    ? Math.min(100, Math.round((totalSpent / monthlyBudget) * 100))
    : 0;
  const rawPct = hasBudget ? Math.round((totalSpent / monthlyBudget) * 100) : 0;
  const isOverBudget = hasBudget && remaining < 0;
  const isNearBudget = hasBudget && !isOverBudget && rawPct >= 80;

  const handleStartEdit = () => {
    setBudgetDraft(String(monthlyBudget));
    setEditingBudget(true);
  };

  const handleSaveBudget = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = Number(budgetDraft.replace(/[^\d.]/g, ''));
    if (Number.isFinite(cleaned) && cleaned >= 0) {
      onUpdateBudget(cleaned);
    }
    setEditingBudget(false);
  };

  const barColor = isOverBudget
    ? '#DC2626'
    : isNearBudget
      ? '#D97706'
      : '#2563EB';

  return (
    <section id="overview" aria-label="Monthly spending summary" className="space-y-4">
      {/* Main hero summary card */}
      <div className="bg-white rounded-3xl p-5 sm:p-7 shadow-[0_2px_16px_rgba(15,23,42,0.05)]">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-500">
              Total spending · {formatMonthLabel(selectedMonth)}
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 tabular-nums font-display leading-none pt-1">
              {formatINR(totalSpent)}
            </h1>
            <p className="text-sm text-slate-500 pt-1">
              {expenseCount === 0
                ? 'No expenses logged for this month yet.'
                : `${expenseCount} ${expenseCount === 1 ? 'expense' : 'expenses'} tracked locally`}
            </p>
          </div>

          {/* Month switcher */}
          <div className="inline-flex items-center self-start gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => onShiftMonth(-1)}
              aria-label="Previous month"
              className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 text-sm font-semibold text-slate-800 whitespace-nowrap min-w-[108px] text-center">
              {(() => {
                const [y, m] = selectedMonth.split('-');
                const d = new Date(Number(y), Number(m) - 1, 1);
                return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
              })()}
            </span>
            <button
              type="button"
              onClick={() => onShiftMonth(1)}
              aria-label="Next month"
              className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-white transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Pocket money budget meter */}
        <div className="mt-6 pt-5 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            {editingBudget ? (
              <form
                onSubmit={handleSaveBudget}
                className="flex items-center gap-2 flex-wrap"
              >
                <label htmlFor="budget-input" className="text-sm font-medium text-slate-700">
                  Monthly pocket money (₹)
                </label>
                <input
                  id="budget-input"
                  type="number"
                  min={0}
                  step="100"
                  value={budgetDraft}
                  onChange={(e) => setBudgetDraft(e.target.value)}
                  className="w-28 h-9 px-3 rounded-lg bg-slate-50 border border-slate-300 text-sm font-semibold text-slate-900 tabular-nums focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  autoFocus
                />
                <button
                  type="submit"
                  aria-label="Save budget"
                  className="h-9 w-9 rounded-lg bg-blue-600 text-white inline-flex items-center justify-center hover:bg-blue-700 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBudget(false)}
                  aria-label="Cancel editing budget"
                  className="h-9 w-9 rounded-lg bg-slate-100 text-slate-600 inline-flex items-center justify-center hover:bg-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-sm text-slate-600">
                  Monthly budget:{' '}
                  <strong className="font-semibold text-slate-900 tabular-nums">
                    {formatINR(monthlyBudget)}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={handleStartEdit}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="w-3 h-3" />
                  Edit
                </button>
              </div>
            )}

            {hasBudget && !editingBudget && (
              <p
                className={`text-sm font-semibold tabular-nums ${
                  isOverBudget
                    ? 'text-red-600'
                    : isNearBudget
                      ? 'text-amber-700'
                      : 'text-emerald-700'
                }`}
              >
                {isOverBudget
                  ? `${formatINR(Math.abs(remaining))} over budget`
                  : `${formatINR(remaining)} left`}
              </p>
            )}
          </div>

          <div
            className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Monthly budget used"
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${progressPct}%`,
                backgroundColor: barColor,
              }}
            />
          </div>

          {hasBudget && (
            <p className="mt-2 text-xs text-slate-500 tabular-nums">
              {rawPct}% of monthly pocket money used
              {isOverBudget && ' — consider pausing non-essential spends'}
              {isNearBudget && ' — getting close to your monthly limit'}
            </p>
          )}
        </div>
      </div>

      {/* Supporting 3-stat strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">
            {isCurrentMonth ? 'Spent today' : 'Month total'}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums font-display">
            {formatINR(isCurrentMonth ? todaySpent : totalSpent)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {isCurrentMonth ? 'So far today' : 'Logged this month'}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">Daily average</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums font-display">
            {formatINR(Math.round(dailyAvg))}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Across {elapsedDays} {elapsedDays === 1 ? 'day' : 'days'}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">Top category</p>
          {topCategory ? (
            <>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 self-center"
                  style={{ backgroundColor: CATEGORY_META[topCategory.category].color }}
                  aria-hidden="true"
                />
                <p className="text-2xl font-bold text-slate-900 font-display truncate">
                  {topCategory.category}
                </p>
              </div>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {formatINR(topCategory.amount)}
                {totalSpent > 0
                  ? ` · ${Math.round((topCategory.amount / totalSpent) * 100)}% of spend`
                  : ''}
              </p>
            </>
          ) : (
            <>
              <p className="mt-1.5 text-2xl font-bold text-slate-400 font-display">—</p>
              <p className="mt-1 text-xs text-slate-500">Add an expense to see</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
