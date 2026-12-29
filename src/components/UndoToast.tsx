import { RotateCcw, X } from 'lucide-react';
import type { Expense } from '../types/expense';
import { formatINR } from '../utils/format';

interface UndoToastProps {
  expense: Expense | null;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoToast({ expense, onUndo, onDismiss }: UndoToastProps) {
  if (!expense) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm bg-slate-900 text-white rounded-2xl px-4 py-3 shadow-xl flex items-center justify-between gap-3 animate-toast-in"
    >
      <p className="text-sm truncate">
        Deleted{' '}
        <span className="font-semibold">{expense.description}</span>{' '}
        <span className="text-slate-300 tabular-nums">
          ({formatINR(expense.amount)})
        </span>
      </p>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onUndo}
          className="inline-flex items-center gap-1 min-h-[34px] px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold text-white transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Undo
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
