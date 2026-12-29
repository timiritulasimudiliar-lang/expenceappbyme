import { useState } from 'react';
import {
  CATEGORIES,
  CATEGORY_META,
  type Category,
} from '../types/expense';
import { formatINR } from '../utils/format';

export interface CategoryTotal {
  category: Category;
  amount: number;
  count: number;
  percent: number;
}

interface CategoryBreakdownProps {
  totals: CategoryTotal[];
  totalSpent: number;
  activeCategory: Category | 'All';
  onSelectCategory: (category: Category | 'All') => void;
}

export function CategoryBreakdown({
  totals,
  totalSpent,
  activeCategory,
  onSelectCategory,
}: CategoryBreakdownProps) {
  const [hoveredCategory, setHoveredCategory] = useState<Category | null>(null);

  const nonZeroTotals = totals.filter((item) => item.amount > 0);
  const focusedCategory =
    hoveredCategory ?? (activeCategory !== 'All' ? activeCategory : null);
  const focusedItem = focusedCategory
    ? totals.find((t) => t.category === focusedCategory) ?? null
    : null;

  // SVG Donut geometry
  const size = 188;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = nonZeroTotals.map((item) => {
    const rawLen = (item.amount / totalSpent) * circumference;
    const gap = nonZeroTotals.length > 1 ? 3 : 0;
    const dashLen = Math.max(0, rawLen - gap);
    const offset = cumulativeOffset;
    cumulativeOffset += rawLen;
    return {
      ...item,
      dashArray: `${dashLen} ${circumference - dashLen}`,
      dashOffset: -offset,
    };
  });

  const handleToggle = (category: Category) => {
    if (activeCategory === category) {
      onSelectCategory('All');
    } else {
      onSelectCategory(category);
    }
  };

  // Ordered full list: non-zero descending first, then zero categories
  const orderedTotals = [...totals].sort((a, b) => {
    if (b.amount !== a.amount) return b.amount - a.amount;
    return CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category);
  });

  return (
    <section
      id="breakdown"
      aria-label="Spending breakdown by category"
      className="bg-white rounded-3xl p-5 sm:p-6 shadow-[0_2px_16px_rgba(15,23,42,0.05)]"
    >
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-display">
            Where your money goes
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Tap any category to filter the expense list below
          </p>
        </div>
        {activeCategory !== 'All' && (
          <button
            type="button"
            onClick={() => onSelectCategory('All')}
            className="text-xs font-semibold text-blue-700 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Clear filter
          </button>
        )}
      </div>

      {totalSpent === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm font-medium text-slate-600">
            No spending to break down for this month yet.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Add an expense to see how your pocket money splits across categories.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-6 items-center">
          {/* Interactive SVG Donut */}
          <div className="relative flex items-center justify-center mx-auto">
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              className="-rotate-90 overflow-visible"
              role="img"
              aria-label="Category spending donut chart"
            >
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#F1F5F9"
                strokeWidth={strokeWidth}
              />
              {segments.map((seg) => {
                const isDimmed =
                  focusedCategory !== null && focusedCategory !== seg.category;
                const isHighlighted = focusedCategory === seg.category;
                return (
                  <circle
                    key={seg.category}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={CATEGORY_META[seg.category].color}
                    strokeWidth={isHighlighted ? strokeWidth + 4 : strokeWidth}
                    strokeDasharray={seg.dashArray}
                    strokeDashoffset={seg.dashOffset}
                    strokeLinecap="butt"
                    className="transition-all duration-200 cursor-pointer"
                    style={{ opacity: isDimmed ? 0.35 : 1 }}
                    onMouseEnter={() => setHoveredCategory(seg.category)}
                    onMouseLeave={() => setHoveredCategory(null)}
                    onClick={() => handleToggle(seg.category)}
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
              <span className="text-xs font-medium text-slate-500 truncate max-w-[110px]">
                {focusedItem ? focusedItem.category : 'All spend'}
              </span>
              <span className="text-xl font-bold text-slate-900 tabular-nums font-display leading-tight mt-0.5">
                {formatINR(focusedItem ? focusedItem.amount : totalSpent)}
              </span>
              {focusedItem && (
                <span className="text-xs font-medium text-slate-500 tabular-nums mt-0.5">
                  {focusedItem.percent}%
                </span>
              )}
            </div>
          </div>

          {/* Clickable horizontal category bars */}
          <div className="space-y-1.5">
            {orderedTotals.map((item) => {
              const meta = CATEGORY_META[item.category];
              const isSelected = activeCategory === item.category;
              const isEmpty = item.amount === 0;
              return (
                <button
                  key={item.category}
                  type="button"
                  disabled={isEmpty}
                  onMouseEnter={() => !isEmpty && setHoveredCategory(item.category)}
                  onMouseLeave={() => setHoveredCategory(null)}
                  onClick={() => handleToggle(item.category)}
                  className={`w-full text-left px-3 py-2 rounded-xl transition-colors ${
                    isEmpty
                      ? 'opacity-45 cursor-default'
                      : 'cursor-pointer hover:bg-slate-50'
                  } ${isSelected ? 'bg-slate-100 ring-1 ring-slate-200' : ''}`}
                >
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: meta.color }}
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-slate-800 truncate">
                        {item.category}
                      </span>
                      <span className="text-xs text-slate-400 tabular-nums shrink-0">
                        {item.count}
                      </span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="font-semibold text-slate-900">
                        {formatINR(item.amount)}
                      </span>
                      <span className="text-xs text-slate-500 w-9 text-right">
                        {item.percent}%
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${item.percent}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
