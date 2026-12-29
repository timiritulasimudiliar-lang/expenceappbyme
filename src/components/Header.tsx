import { Plus, Wallet } from 'lucide-react';

export type AppView = 'overview' | 'dashboards';

interface HeaderProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  onOpenAdd: () => void;
  onOpenBigScreen: () => void;
}

export function Header({
  activeView,
  onChangeView,
  onOpenAdd,
  onOpenBigScreen,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#F5F7FB]/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => {
            onChangeView('overview');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded-lg"
        >
          <span className="w-8 h-8 rounded-xl bg-blue-600 text-white inline-flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" strokeWidth={2.2} />
          </span>
          Expense Buddy
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => {
              onChangeView('overview');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-current={activeView === 'overview' ? 'page' : undefined}
            className={`transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 cursor-pointer ${
              activeView === 'overview'
                ? 'text-slate-900 font-semibold border-blue-600'
                : 'text-slate-500 border-transparent hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeView('dashboards');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-current={activeView === 'dashboards' ? 'page' : undefined}
            className={`transition-colors whitespace-nowrap shrink-0 py-1.5 border-b-2 cursor-pointer ${
              activeView === 'dashboards'
                ? 'text-slate-900 font-semibold border-blue-600'
                : 'text-slate-500 border-transparent hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            Dashboards
          </button>
          <button
            type="button"
            onClick={onOpenBigScreen}
            className="text-slate-500 border-b-2 border-transparent hover:text-slate-900 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 py-1.5 cursor-pointer"
          >
            Talk
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={onOpenAdd}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Plus className="w-4 h-4" strokeWidth={2.5} />
          <span>Add Expense</span>
        </button>
      </div>
    </header>
  );
}
