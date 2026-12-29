import { useState, type FormEvent } from 'react';
import { Check, Plus } from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_META,
  Category,
} from '../types/expense';
import { getTodayISO } from '../utils/format';
import type { NewExpenseInput } from '../hooks/useExpenses';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseFormProps {
  onAdd: (expense: NewExpenseInput) => void;
  defaultDate?: string;
  onSuccess?: () => void;
  heading?: string;
  autoFocusAmount?: boolean;
}

const QUICK_AMOUNTS = [50, 100, 200, 500];

export function ExpenseForm({
  onAdd,
  defaultDate,
  onSuccess,
  heading = 'Add an expense',
  autoFocusAmount = false,
}: ExpenseFormProps) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<Category>(Category.Food);
  const [date, setDate] = useState(defaultDate ?? getTodayISO());
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);

    if (!amount.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter an amount greater than ₹0.');
      return;
    }

    if (!date) {
      setError('Pick a date for this expense.');
      return;
    }

    if (!description.trim()) {
      setError('Add a short description (e.g. Canteen chai).');
      return;
    }

    setError(null);
    onAdd({
      amount: numericAmount,
      category,
      date,
      description: description.trim(),
    });

    setAmount('');
    setDescription('');
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1800);
    onSuccess?.();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {heading && (
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-display">
            {heading}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Saved right in your browser — no login needed
          </p>
        </div>
      )}

      {/* Amount in INR */}
      <div>
        <label
          htmlFor={`expense-amount-${autoFocusAmount ? 'sheet' : 'card'}`}
          className="block text-sm font-medium text-slate-700 mb-1.5"
        >
          Amount (₹)
        </label>
        <div className="relative">
          <span
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg font-semibold text-slate-400 pointer-events-none"
            aria-hidden="true"
          >
            ₹
          </span>
          <input
            id={`expense-amount-${autoFocusAmount ? 'sheet' : 'card'}`}
            type="number"
            inputMode="decimal"
            min="1"
            step="any"
            placeholder="0"
            value={amount}
            autoFocus={autoFocusAmount}
            onChange={(e) => {
              setAmount(e.target.value);
              if (error) setError(null);
            }}
            className="w-full h-12 pl-9 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-xl font-bold text-slate-900 tabular-nums placeholder:text-slate-300 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-colors"
          />
        </div>
        <div className="flex items-center gap-2 mt-2">
          {QUICK_AMOUNTS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setAmount(String(preset));
                if (error) setError(null);
              }}
              className="flex-1 min-h-[34px] rounded-lg bg-slate-100 hover:bg-slate-200/80 text-xs font-semibold text-slate-700 tabular-nums transition-colors cursor-pointer"
            >
              ₹{preset}
            </button>
          ))}
        </div>
      </div>

      {/* Category Picker */}
      <div>
        <span className="block text-sm font-medium text-slate-700 mb-1.5">
          Category
        </span>
        <div className="grid grid-cols-3 gap-2">
          {CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const selected = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={selected}
                className={`flex flex-col items-center justify-center gap-1.5 min-h-[68px] p-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  selected
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'bg-slate-50/70 border-slate-200/80 text-slate-600 hover:bg-white hover:border-slate-300'
                }`}
                style={
                  selected
                    ? {
                        borderColor: meta.color,
                        boxShadow: `0 0 0 1px ${meta.color}`,
                      }
                    : undefined
                }
              >
                <CategoryIcon category={cat} size="sm" />
                <span>{meta.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Date */}
      <div>
        <label
          htmlFor={`expense-date-${autoFocusAmount ? 'sheet' : 'card'}`}
          className="block text-sm font-medium text-slate-700 mb-1.5"
        >
          Date
        </label>
        <input
          id={`expense-date-${autoFocusAmount ? 'sheet' : 'card'}`}
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            if (error) setError(null);
          }}
          className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-colors"
        />
      </div>

      {/* Description */}
      <div>
        <label
          htmlFor={`expense-desc-${autoFocusAmount ? 'sheet' : 'card'}`}
          className="block text-sm font-medium text-slate-700 mb-1.5"
        >
          Description
        </label>
        <input
          id={`expense-desc-${autoFocusAmount ? 'sheet' : 'card'}`}
          type="text"
          maxLength={80}
          placeholder={CATEGORY_META[category].placeholder}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            if (error) setError(null);
          }}
          className="w-full h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-colors"
        />
      </div>

      {error && (
        <p
          role="alert"
          className="text-xs font-medium text-red-700 bg-red-50 px-3 py-2 rounded-lg"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        className={`w-full min-h-[46px] rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
          justAdded
            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
            : 'bg-blue-600 hover:bg-blue-700 text-white'
        }`}
      >
        {justAdded ? (
          <>
            <Check className="w-4 h-4" strokeWidth={2.5} />
            <span>Expense added</span>
          </>
        ) : (
          <>
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            <span>Save expense</span>
          </>
        )}
      </button>
    </form>
  );
}
