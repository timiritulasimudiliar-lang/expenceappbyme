/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BarChart3, Mic, RotateCcw, Trash2 } from 'lucide-react';
import { Header, type AppView } from './components/Header';
import { SummaryHero } from './components/SummaryHero';
import {
  CategoryBreakdown,
  type CategoryTotal,
} from './components/CategoryBreakdown';
import { DashboardView } from './components/DashboardView';
import { AgentChat } from './components/AgentChat';
import { AgentBigScreen } from './components/AgentBigScreen';
import { ExpenseList } from './components/ExpenseList';
import { MobileAddSheet } from './components/MobileAddSheet';
import { UndoToast } from './components/UndoToast';
import { useExpenses, type NewExpenseInput } from './hooks/useExpenses';
import { useAgentChat } from './hooks/useAgentChat';
import {
  CATEGORIES,
  SortOption,
  type Category,
  type Expense,
} from './types/expense';
import {
  exportExpensesToCSV,
  getCurrentMonthKey,
  getMonthKey,
  getTodayISO,
  shiftMonthKey,
} from './utils/format';

export default function App() {
  const {
    expenses,
    monthlyBudget,
    addExpense,
    appendExpenses,
    deleteExpense,
    restoreExpense,
    setMonthlyBudget,
    resetToSampleData,
    clearAllExpenses,
  } = useExpenses();

  const [activeView, setActiveView] = useState<AppView>('overview');
  const [bigScreenOpen, setBigScreenOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getCurrentMonthKey()
  );
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>(
    'All'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>(SortOption.Newest);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [deletedExpense, setDeletedExpense] = useState<Expense | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // All expenses belonging to the selected month
  const monthExpenses = useMemo(
    () => expenses.filter((e) => getMonthKey(e.date) === selectedMonth),
    [expenses, selectedMonth]
  );

  // Total spending for the selected month
  const totalSpent = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );

  // Today's spending
  const todayISO = getTodayISO();
  const todaySpent = useMemo(
    () =>
      expenses
        .filter((e) => e.date === todayISO)
        .reduce((sum, e) => sum + e.amount, 0),
    [expenses, todayISO]
  );

  // Category totals for the selected month
  const categoryTotals: CategoryTotal[] = useMemo(() => {
    const map = new Map<Category, { amount: number; count: number }>();
    for (const cat of CATEGORIES) {
      map.set(cat, { amount: 0, count: 0 });
    }
    for (const exp of monthExpenses) {
      const current = map.get(exp.category);
      if (current) {
        current.amount += exp.amount;
        current.count += 1;
      }
    }
    return CATEGORIES.map((category) => {
      const entry = map.get(category) ?? { amount: 0, count: 0 };
      const percent =
        totalSpent > 0 ? Math.round((entry.amount / totalSpent) * 100) : 0;
      return {
        category,
        amount: entry.amount,
        count: entry.count,
        percent,
      };
    });
  }, [monthExpenses, totalSpent]);

  const topCategory = useMemo(() => {
    const sorted = [...categoryTotals]
      .filter((item) => item.amount > 0)
      .sort((a, b) => b.amount - a.amount);
    if (sorted.length === 0) return null;
    return { category: sorted[0].category, amount: sorted[0].amount };
  }, [categoryTotals]);

  // Filtered and sorted list
  const visibleExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = monthExpenses.filter((exp) => {
      const matchesCat =
        selectedCategory === 'All' || exp.category === selectedCategory;
      const matchesSearch =
        q.length === 0 ||
        exp.description.toLowerCase().includes(q) ||
        exp.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case SortOption.Oldest:
          return a.date.localeCompare(b.date) || a.createdAt - b.createdAt;
        case SortOption.Highest:
          return b.amount - a.amount || b.createdAt - a.createdAt;
        case SortOption.Lowest:
          return a.amount - b.amount || b.createdAt - a.createdAt;
        case SortOption.Newest:
        default:
          return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
      }
    });
  }, [monthExpenses, selectedCategory, searchQuery, sortBy]);

  const handleShiftMonth = (delta: number) => {
    setSelectedMonth((prev) => shiftMonthKey(prev, delta));
    setSelectedCategory('All');
    setSearchQuery('');
  };

  const handleAddExpense = (input: NewExpenseInput) => {
    const created = addExpense(input);
    const createdMonth = getMonthKey(created.date);
    if (createdMonth !== selectedMonth) {
      setSelectedMonth(createdMonth);
    }
    if (selectedCategory !== 'All' && selectedCategory !== created.category) {
      setSelectedCategory('All');
    }
  };

  const handleAgentExpensesAdded = (added: Expense[]) => {
    appendExpenses(added);
    const latest = added[added.length - 1];
    if (latest) {
      const targetMonth = getMonthKey(latest.date);
      if (targetMonth !== selectedMonth) {
        setSelectedMonth(targetMonth);
      }
      if (selectedCategory !== 'All' && selectedCategory !== latest.category) {
        setSelectedCategory('All');
      }
      if (searchQuery.trim()) {
        setSearchQuery('');
      }
    }
  };

  const agent = useAgentChat({
    expenses,
    onExpensesAdded: handleAgentExpensesAdded,
  });

  const handleDeleteExpense = (id: string) => {
    const removed = deleteExpense(id);
    if (removed) {
      setDeletedExpense(removed);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setDeletedExpense(null);
      }, 4800);
    }
  };

  const handleUndoDelete = () => {
    if (deletedExpense) {
      restoreExpense(deletedExpense);
      setDeletedExpense(null);
    }
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  };

  const handleDismissToast = () => {
    setDeletedExpense(null);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  };

  const handleExportCSV = () => {
    exportExpensesToCSV(
      visibleExpenses,
      `expense-buddy-${selectedMonth}.csv`
    );
  };

  const handleResetSamples = () => {
    resetToSampleData();
    setSelectedMonth(getCurrentMonthKey());
    setSelectedCategory('All');
    setSearchQuery('');
    setConfirmClear(false);
  };

  const handleConfirmClear = () => {
    clearAllExpenses();
    setSelectedCategory('All');
    setSearchQuery('');
    setConfirmClear(false);
  };

  const handleSelectCategory = (cat: Category | 'All') => {
    setSelectedCategory(cat);
  };

  const handleJumpToOverviewCategory = (cat: Category | 'All') => {
    setSelectedCategory(cat);
    setActiveView('overview');
    window.setTimeout(() => {
      document.getElementById('expenses')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-slate-900 flex flex-col">
      <Header
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenAdd={() => setSheetOpen(true)}
        onOpenBigScreen={() => setBigScreenOpen(true)}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
        {/* Mobile view switcher (keeps sticky header compact under 15% cap) */}
        <div
          role="tablist"
          aria-label="App views"
          className="md:hidden grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-xl mb-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'overview'}
            onClick={() => setActiveView('overview')}
            className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
              activeView === 'overview'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'dashboards'}
            onClick={() => setActiveView('dashboards')}
            className={`min-h-[40px] rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
              activeView === 'dashboards'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Charts
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={bigScreenOpen}
            onClick={() => setBigScreenOpen(true)}
            className="min-h-[40px] rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-1 text-blue-700 hover:bg-white/60 transition-colors cursor-pointer"
          >
            <Mic className="w-4 h-4" />
            Talk
          </button>
        </div>

        {activeView === 'dashboards' ? (
          <DashboardView
            expenses={expenses}
            selectedMonth={selectedMonth}
            onShiftMonth={handleShiftMonth}
            onSelectMonth={(monthKey) => {
              setSelectedMonth(monthKey);
              setSelectedCategory('All');
            }}
            monthlyBudget={monthlyBudget}
            categoryTotals={categoryTotals}
            onFilterCategoryInOverview={handleJumpToOverviewCategory}
            onOpenAdd={() => setSheetOpen(true)}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_390px] gap-5 lg:gap-7 items-start">
            {/* Left Column: Summary, Breakdown, and Expense List */}
            <div className="space-y-5 sm:space-y-6 min-w-0">
              <ExpenseList
                expenses={visibleExpenses}
                totalCountInMonth={monthExpenses.length}
                selectedCategory={selectedCategory}
                onSelectCategory={handleSelectCategory}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                sortBy={sortBy}
                onSortChange={setSortBy}
                onDelete={handleDeleteExpense}
                onExportCSV={handleExportCSV}
                onOpenAdd={() => setSheetOpen(true)}
              />

              <SummaryHero
                selectedMonth={selectedMonth}
                onShiftMonth={handleShiftMonth}
                totalSpent={totalSpent}
                monthlyBudget={monthlyBudget}
                onUpdateBudget={setMonthlyBudget}
                expenseCount={monthExpenses.length}
                todaySpent={todaySpent}
                topCategory={topCategory}
              />

              {/* Compact preview inviting students to explore Graphs & Cartoon Budget Guide */}
              <button
                type="button"
                onClick={() => {
                  setActiveView('dashboards');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full text-left bg-white hover:bg-blue-50/40 rounded-3xl p-4 sm:p-5 shadow-[0_2px_16px_rgba(15,23,42,0.05)] transition-colors flex items-center gap-4 sm:gap-5 cursor-pointer group focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                <div className="w-20 h-16 sm:w-24 sm:h-[72px] rounded-2xl overflow-hidden bg-[#F0F4FA] shrink-0">
                  <img
                    src="/src/assets/images/cartoon_budget_saving_1798534147045.jpg"
                    alt="Cartoon student saving a coin in a piggy bank"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm sm:text-base font-bold text-slate-900 font-display leading-snug">
                    Open Dashboards &amp; cartoon budget guide
                  </p>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5 line-clamp-2">
                    Explore daily spending bars, budget pace line, 6-month trend, and visual student tips.
                  </p>
                </div>
                <span className="w-10 h-10 rounded-xl bg-blue-600 text-white inline-flex items-center justify-center shrink-0 transition-transform group-hover:translate-x-0.5">
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>

              <CategoryBreakdown
                totals={categoryTotals}
                totalSpent={totalSpent}
                activeCategory={selectedCategory}
                onSelectCategory={handleSelectCategory}
              />
            </div>

            {/* Right Column: Sticky Expense Buddy Agent Chat */}
            <aside className="lg:sticky lg:top-24">
              <AgentChat
                agent={agent}
                onOpenBigScreen={() => setBigScreenOpen(true)}
              />
            </aside>
          </div>
        )}
      </main>

      {/* Quiet local data footer */}
      <footer className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 mt-2 border-t border-slate-200/70">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-500">
          <p>
            Expense Buddy stores everything locally in your browser using fictional sample data.
          </p>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={handleResetSamples}
              className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 font-medium transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset sample data
            </button>

            {confirmClear ? (
              <div className="inline-flex items-center gap-1.5">
                <span className="text-red-700 font-semibold">Clear all?</span>
                <button
                  type="button"
                  onClick={handleConfirmClear}
                  className="min-h-[34px] px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold transition-colors cursor-pointer"
                >
                  Yes, clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[34px] px-2.5 rounded-lg bg-slate-200/80 hover:bg-slate-300/70 text-slate-700 font-medium transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                disabled={expenses.length === 0}
                className="inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-lg text-slate-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed font-medium transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear all
              </button>
            )}
          </div>
        </div>
      </footer>

      <AgentBigScreen
        open={bigScreenOpen}
        onClose={() => setBigScreenOpen(false)}
        agent={agent}
      />

      <MobileAddSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onAdd={handleAddExpense}
      />

      <UndoToast
        expense={deletedExpense}
        onUndo={handleUndoDelete}
        onDismiss={handleDismissToast}
      />
    </div>
  );
}
