import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { NewExpenseInput } from '../hooks/useExpenses';
import { ExpenseForm } from './ExpenseForm';

interface MobileAddSheetProps {
  open: boolean;
  onClose: () => void;
  onAdd: (expense: NewExpenseInput) => void;
  defaultDate?: string;
}

export function MobileAddSheet({
  open,
  onClose,
  onAdd,
  defaultDate,
}: MobileAddSheetProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add expense"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
      />

      {/* Sheet / Dialog */}
      <div className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] overflow-y-auto animate-sheet-up p-5 sm:p-6">
        {/* Grab handle on mobile */}
        <div
          className="w-10 h-1.5 rounded-full bg-slate-200 mx-auto mb-3 sm:hidden"
          aria-hidden="true"
        />

        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 font-display">
              Add an expense
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Log your pocket money spend in seconds
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add expense dialog"
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ExpenseForm
          onAdd={onAdd}
          defaultDate={defaultDate}
          heading=""
          autoFocusAmount
          onSuccess={onClose}
        />
      </div>
    </div>
  );
}
