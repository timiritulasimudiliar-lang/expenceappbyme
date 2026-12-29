import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
} from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_META,
  Category,
  type Expense,
} from '../types/expense';
import {
  formatINR,
  formatMonthLabel,
  getCurrentMonthKey,
  getDaysInMonth,
  getElapsedDaysInMonth,
  getMonthKey,
  shiftMonthKey,
} from '../utils/format';
import { CategoryBreakdown, type CategoryTotal } from './CategoryBreakdown';
import { BudgetTipCard } from './BudgetTipCard';

const CARTOON_BUDGET_SAVING = '/src/assets/images/cartoon_budget_saving_1798534147045.jpg';
const CARTOON_NEEDS_WANTS = '/src/assets/images/cartoon_needs_wants_1798534146983.jpg';
const CARTOON_TRACK_DAILY = '/src/assets/images/cartoon_track_daily_1798534148790.jpg';
const CARTOON_SMART_ALERT = '/src/assets/images/cartoon_smart_alert_1798534148111.jpg';

const ESSENTIAL_CATEGORIES = new Set<Category>([
  Category.Food,
  Category.Travel,
  Category.Study,
]);

interface DashboardViewProps {
  expenses: Expense[];
  selectedMonth: string;
  onShiftMonth: (delta: number) => void;
  onSelectMonth: (monthKey: string) => void;
  monthlyBudget: number;
  categoryTotals: CategoryTotal[];
  onFilterCategoryInOverview: (cat: Category | 'All') => void;
  onOpenAdd: () => void;
}

interface DailyPoint {
  day: number;
  label: string;
  amount: number;
  count: number;
  cumulative: number;
  idealPace: number;
}

export function DashboardView({
  expenses,
  selectedMonth,
  onShiftMonth,
  onSelectMonth,
  monthlyBudget,
  categoryTotals,
  onFilterCategoryInOverview,
  onOpenAdd,
}: DashboardViewProps) {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [hoveredPaceDay, setHoveredPaceDay] = useState<number | null>(null);
  const [hoveredMonthKey, setHoveredMonthKey] = useState<string | null>(null);

  const monthExpenses = useMemo(
    () => expenses.filter((e) => getMonthKey(e.date) === selectedMonth),
    [expenses, selectedMonth]
  );

  const totalSpent = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses]
  );

  const daysInMonth = getDaysInMonth(selectedMonth);
  const elapsedDays = getElapsedDaysInMonth(selectedMonth);
  const isCurrentMonth = selectedMonth === getCurrentMonthKey();
  const remainingDays = Math.max(0, daysInMonth - elapsedDays);
  const remainingBudget = monthlyBudget - totalSpent;
  const safeDailyLeft =
    monthlyBudget > 0 && remainingBudget > 0
      ? remainingBudget / Math.max(1, isCurrentMonth ? remainingDays || 1 : daysInMonth)
      : 0;
  const dailyAvg = monthExpenses.length > 0 ? totalSpent / elapsedDays : 0;

  const highestExpense = useMemo(() => {
    if (monthExpenses.length === 0) return null;
    return monthExpenses.reduce((max, item) =>
      item.amount > max.amount ? item : max
    );
  }, [monthExpenses]);

  // Daily breakdown for selected month
  const dailyData: DailyPoint[] = useMemo(() => {
    const sums = new Map<number, { amount: number; count: number }>();
    for (const exp of monthExpenses) {
      const day = Number(exp.date.slice(8, 10));
      const existing = sums.get(day);
      if (existing) {
        existing.amount += exp.amount;
        existing.count += 1;
      } else {
        sums.set(day, { amount: exp.amount, count: 1 });
      }
    }

    let running = 0;
    const points: DailyPoint[] = [];
    for (let day = 1; day <= daysInMonth; day += 1) {
      const entry = sums.get(day) ?? { amount: 0, count: 0 };
      running += entry.amount;
      points.push({
        day,
        label: `${day}`,
        amount: entry.amount,
        count: entry.count,
        cumulative: running,
        idealPace: (monthlyBudget / daysInMonth) * day,
      });
    }
    return points;
  }, [monthExpenses, daysInMonth, monthlyBudget]);

  // Last 6 months trend ending at selectedMonth
  const monthlyTrend = useMemo(() => {
    const buckets: { monthKey: string; label: string; total: number; count: number }[] = [];
    for (let offset = -5; offset <= 0; offset += 1) {
      const key = shiftMonthKey(selectedMonth, offset);
      const [y, m] = key.split('-');
      const d = new Date(Number(y), Number(m) - 1, 1);
      const matching = expenses.filter((e) => getMonthKey(e.date) === key);
      buckets.push({
        monthKey: key,
        label: d.toLocaleDateString('en-IN', { month: 'short' }),
        total: matching.reduce((sum, e) => sum + e.amount, 0),
        count: matching.length,
      });
    }
    return buckets;
  }, [expenses, selectedMonth]);

  // Needs (Essentials) vs Wants (Lifestyle) split for cartoon tip card
  const needsWants = useMemo(() => {
    let needs = 0;
    let wants = 0;
    for (const exp of monthExpenses) {
      if (ESSENTIAL_CATEGORIES.has(exp.category)) {
        needs += exp.amount;
      } else {
        wants += exp.amount;
      }
    }
    const total = needs + wants;
    const needsPct = total > 0 ? Math.round((needs / total) * 100) : 0;
    const wantsPct = total > 0 ? 100 - needsPct : 0;
    return { needs, wants, total, needsPct, wantsPct };
  }, [monthExpenses]);

  // Daily Bar Chart scaling
  const dailyBudgetLine = monthlyBudget > 0 ? monthlyBudget / daysInMonth : 0;
  const maxDailyVal = Math.max(
    100,
    dailyBudgetLine * 1.15,
    ...dailyData.map((d) => d.amount)
  );
  const activeDailyPoint =
    hoveredDay !== null
      ? dailyData.find((d) => d.day === hoveredDay) ?? null
      : null;

  // Cumulative Pace Chart SVG geometry
  const paceW = 640;
  const paceH = 220;
  const padL = 52;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const innerW = paceW - padL - padR;
  const innerH = paceH - padT - padB;

  const maxPaceVal = Math.max(
    500,
    monthlyBudget,
    ...dailyData.map((d) => d.cumulative)
  );
  const xForDay = (day: number) =>
    padL + ((day - 1) / Math.max(1, daysInMonth - 1)) * innerW;
  const yForAmount = (val: number) =>
    padT + innerH - (val / maxPaceVal) * innerH;

  const idealLinePath = `M ${xForDay(1)} ${yForAmount(dailyData[0]?.idealPace ?? 0)} L ${xForDay(daysInMonth)} ${yForAmount(monthlyBudget)}`;

  const maxPlotDay = isCurrentMonth ? elapsedDays : daysInMonth;
  const actualPlotPoints = dailyData.filter((d) => d.day <= maxPlotDay);
  const actualLinePath = actualPlotPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xForDay(pt.day)} ${yForAmount(pt.cumulative)}`)
    .join(' ');
  const actualAreaPath =
    actualPlotPoints.length > 0
      ? `${actualLinePath} L ${xForDay(actualPlotPoints[actualPlotPoints.length - 1].day)} ${padT + innerH} L ${xForDay(1)} ${padT + innerH} Z`
      : '';

  const activePacePoint =
    hoveredPaceDay !== null
      ? dailyData.find((d) => d.day === hoveredPaceDay) ?? null
      : null;

  // 6-Month trend scaling
  const maxTrendVal = Math.max(
    monthlyBudget > 0 ? monthlyBudget : 500,
    ...monthlyTrend.map((m) => m.total)
  );
  const activeTrendMonth = hoveredMonthKey
    ? monthlyTrend.find((m) => m.monthKey === hoveredMonthKey) ?? null
    : null;

  // Short month helper
  const shortSelectedMonth = (() => {
    const [y, m] = selectedMonth.split('-');
    return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric',
    });
  })();

  // Weekly pace guidance
  const weeklyBudget = monthlyBudget / 4;
  const paceRatio =
    monthlyBudget > 0
      ? totalSpent / ((monthlyBudget / daysInMonth) * elapsedDays)
      : 0;
  const paceLabel =
    monthlyBudget <= 0
      ? 'Set a budget to track pace'
      : paceRatio <= 0.9
        ? 'Ahead of goal — saving nicely'
        : paceRatio <= 1.05
          ? 'Right on track this month'
          : 'Spending faster than planned';

  const savingsGoal = Math.round(monthlyBudget * 0.2);

  // Axis ticks for pace chart
  const yTicks = [0, 0.5, 1].map((f) => Math.round(maxPaceVal * f));
  const xTicks = [1, Math.round(daysInMonth / 2), daysInMonth];

  return (
    <div className="space-y-6">
      {/* Dashboard Top Header + Month Switcher */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-display text-balance">
            Spending dashboards
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Visual graphs and friendly cartoon guides for {formatMonthLabel(selectedMonth)}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex items-center gap-1 p-1 bg-white rounded-xl shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
            <button
              type="button"
              onClick={() => onShiftMonth(-1)}
              aria-label="Previous month"
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2 text-sm font-semibold text-slate-800 whitespace-nowrap min-w-[96px] text-center">
              {shortSelectedMonth}
            </span>
            <button
              type="button"
              onClick={() => onShiftMonth(1)}
              aria-label="Next month"
              className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 4 KPI Snapshot Strip */}
      <section
        aria-label="Key monthly metrics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">Total spent</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 tabular-nums font-display">
            {formatINR(totalSpent)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {monthExpenses.length}{' '}
            {monthExpenses.length === 1 ? 'entry' : 'entries'}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">Budget left</p>
          <p
            className={`mt-1.5 text-xl sm:text-2xl font-bold tabular-nums font-display ${
              remainingBudget < 0 ? 'text-red-600' : 'text-emerald-700'
            }`}
          >
            {remainingBudget < 0
              ? `-${formatINR(Math.abs(remainingBudget))}`
              : formatINR(remainingBudget)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Of {formatINR(monthlyBudget)}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">Safe daily spend</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 tabular-nums font-display">
            {formatINR(Math.round(safeDailyLeft))}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {isCurrentMonth
              ? `${remainingDays} ${remainingDays === 1 ? 'day' : 'days'} remaining`
              : `Across ${daysInMonth} days`}
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">Largest expense</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 tabular-nums font-display">
            {highestExpense ? formatINR(highestExpense.amount) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 truncate">
            {highestExpense
              ? `${highestExpense.description} · ${highestExpense.category}`
              : 'No expenses yet'}
          </p>
        </div>
      </section>

      {/* Graphs Row 1: Daily Spending Bar Chart + Cumulative Pace Line Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Daily Spending Bar Graph */}
        <section
          aria-label="Daily spending bar graph"
          className="bg-white rounded-3xl p-5 sm:p-6 shadow-[0_2px_16px_rgba(15,23,42,0.05)] flex flex-col"
        >
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-display">
                Daily spending
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5 tabular-nums">
                {activeDailyPoint
                  ? `Day ${activeDailyPoint.day}: ${formatINR(activeDailyPoint.amount)} · ${activeDailyPoint.count} ${activeDailyPoint.count === 1 ? 'item' : 'items'}`
                  : `Tap or hover any day · Avg ${formatINR(Math.round(dailyAvg))}/day`}
              </p>
            </div>
            {dailyBudgetLine > 0 && (
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0 tabular-nums">
                Target {formatINR(Math.round(dailyBudgetLine))}
              </span>
            )}
          </div>

          <div className="relative flex-1 min-h-[210px] pt-3">
            <div className="h-[190px] flex items-end gap-[3px] sm:gap-1 relative z-20">
              {/* Dashed ideal daily budget reference line */}
              {dailyBudgetLine > 0 && (
                <div
                  className="absolute left-0 right-0 border-t border-dashed border-amber-500/80 pointer-events-none z-10"
                  style={{
                    bottom: `${Math.min(100, (dailyBudgetLine / maxDailyVal) * 100)}%`,
                  }}
                />
              )}

              {dailyData.map((pt) => {
                const heightPct =
                  pt.amount > 0 ? Math.max(4, (pt.amount / maxDailyVal) * 100) : 2;
                const isOverTarget = dailyBudgetLine > 0 && pt.amount > dailyBudgetLine;
                const isHovered = hoveredDay === pt.day;
                const isTodayBar =
                  isCurrentMonth && pt.day === new Date().getDate();
                const barColor =
                  pt.amount === 0
                    ? '#E2E8F0'
                    : isOverTarget
                      ? '#EA580C'
                      : isHovered || isTodayBar
                        ? '#1D4ED8'
                        : '#3B82F6';

                return (
                  <button
                    key={pt.day}
                    type="button"
                    aria-label={`Day ${pt.day}: ${formatINR(pt.amount)}`}
                    onMouseEnter={() => setHoveredDay(pt.day)}
                    onMouseLeave={() => setHoveredDay(null)}
                    onFocus={() => setHoveredDay(pt.day)}
                    onBlur={() => setHoveredDay(null)}
                    onClick={() =>
                      setHoveredDay((prev) => (prev === pt.day ? null : pt.day))
                    }
                    className="flex-1 h-full flex flex-col justify-end items-center group cursor-pointer focus:outline-none"
                  >
                    <span
                      className="w-full max-w-[14px] rounded-t-md transition-all duration-200"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: barColor,
                        opacity:
                          hoveredDay !== null && !isHovered ? 0.45 : 1,
                      }}
                    />
                  </button>
                );
              })}
            </div>

            {/* X-axis day markers */}
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-400 mt-2 tabular-nums">
              <span>Day 1</span>
              <span>Day {Math.round(daysInMonth / 2)}</span>
              <span>Day {daysInMonth}</span>
            </div>
          </div>
        </section>

        {/* Cumulative Budget Pace Line Graph */}
        <section
          aria-label="Budget pace line graph"
          className="bg-white rounded-3xl p-5 sm:p-6 shadow-[0_2px_16px_rgba(15,23,42,0.05)] flex flex-col"
        >
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 font-display">
                Budget pace
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5 tabular-nums">
                {activePacePoint
                  ? `Day ${activePacePoint.day}: ${formatINR(activePacePoint.cumulative)} spent vs ${formatINR(Math.round(activePacePoint.idealPace))} pace`
                  : paceLabel}
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-500 shrink-0">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-0.5 rounded bg-blue-600" aria-hidden="true" />
                Actual
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  className="w-2.5 h-0.5 rounded bg-slate-400"
                  aria-hidden="true"
                />
                Ideal
              </span>
            </div>
          </div>

          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${paceW} ${paceH}`}
              className="w-full h-auto max-h-[225px]"
              role="img"
              aria-label="Cumulative spending compared to ideal monthly budget pace"
              onMouseLeave={() => setHoveredPaceDay(null)}
            >
              <defs>
                <linearGradient id="paceAreaGrad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#2563EB" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {yTicks.map((tick) => {
                const y = yForAmount(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      x2={paceW - padR}
                      y1={y}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeWidth="1"
                    />
                    <text
                      x={padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill="#64748B"
                    >
                      {tick === 0 ? '₹0' : `₹${tick >= 1000 ? `${(tick / 1000).toFixed(tick % 1000 === 0 ? 0 : 1)}k` : tick}`}
                    </text>
                  </g>
                );
              })}

              {/* Ideal linear budget line */}
              {monthlyBudget > 0 && (
                <path
                  d={idealLinePath}
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth="2"
                  strokeDasharray="6 5"
                />
              )}

              {/* Actual area + line */}
              {actualAreaPath && (
                <path d={actualAreaPath} fill="url(#paceAreaGrad)" />
              )}
              {actualLinePath && (
                <path
                  d={actualLinePath}
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Final actual dot */}
              {actualPlotPoints.length > 0 && (() => {
                const last = actualPlotPoints[actualPlotPoints.length - 1];
                return (
                  <circle
                    cx={xForDay(last.day)}
                    cy={yForAmount(last.cumulative)}
                    r="5"
                    fill="#2563EB"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                );
              })()}

              {/* Hovered crosshair */}
              {activePacePoint && (
                <g>
                  <line
                    x1={xForDay(activePacePoint.day)}
                    x2={xForDay(activePacePoint.day)}
                    y1={padT}
                    y2={padT + innerH}
                    stroke="#CBD5E1"
                    strokeWidth="1.5"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx={xForDay(activePacePoint.day)}
                    cy={yForAmount(activePacePoint.cumulative)}
                    r="6"
                    fill="#1D4ED8"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                </g>
              )}

              {/* X-axis labels */}
              {xTicks.map((d) => (
                <text
                  key={d}
                  x={xForDay(d)}
                  y={paceH - 8}
                  textAnchor={d === 1 ? 'start' : d === daysInMonth ? 'end' : 'middle'}
                  fontSize="11"
                  fill="#64748B"
                >
                  Day {d}
                </text>
              ))}

              {/* Invisible interactive hit bands */}
              {dailyData.map((pt) => {
                const bandW = innerW / daysInMonth;
                return (
                  <rect
                    key={pt.day}
                    x={xForDay(pt.day) - bandW / 2}
                    y={padT}
                    width={bandW}
                    height={innerH}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredPaceDay(pt.day)}
                    onClick={() =>
                      setHoveredPaceDay((prev) => (prev === pt.day ? null : pt.day))
                    }
                  />
                );
              })}
            </svg>
          </div>
        </section>
      </div>

      {/* Graphs Row 2: Category Donut + 6-Month Spending Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <CategoryBreakdown
          totals={categoryTotals}
          totalSpent={totalSpent}
          activeCategory="All"
          onSelectCategory={(cat) => {
            if (cat !== 'All') {
              onFilterCategoryInOverview(cat);
            }
          }}
        />

        {/* 6-Month Comparison Bar Chart */}
        <section
          aria-label="Six month spending trend"
          className="bg-white rounded-3xl p-5 sm:p-6 shadow-[0_2px_16px_rgba(15,23,42,0.05)] flex flex-col"
        >
          <div className="flex items-start justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 font-display">
                6-month trend
              </h2>
              <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
                {activeTrendMonth
                  ? `${activeTrendMonth.label}: ${formatINR(activeTrendMonth.total)} · ${activeTrendMonth.count} ${activeTrendMonth.count === 1 ? 'item' : 'items'}`
                  : 'Click a month bar to inspect it'}
              </p>
            </div>
          </div>

          <div className="flex-1 flex items-end gap-3 sm:gap-5 min-h-[200px] pt-6">
            {monthlyTrend.map((bucket) => {
              const isSelected = bucket.monthKey === selectedMonth;
              const heightPct =
                bucket.total > 0
                  ? Math.max(8, (bucket.total / maxTrendVal) * 100)
                  : 4;
              return (
                <button
                  key={bucket.monthKey}
                  type="button"
                  onClick={() => onSelectMonth(bucket.monthKey)}
                  onMouseEnter={() => setHoveredMonthKey(bucket.monthKey)}
                  onMouseLeave={() => setHoveredMonthKey(null)}
                  className="flex-1 h-[185px] flex flex-col justify-end items-center gap-2 cursor-pointer group focus-visible:outline-2 focus-visible:outline-blue-600 rounded-xl"
                >
                  <span className="text-[11px] font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                    {bucket.total > 0 ? formatINR(bucket.total) : '₹0'}
                  </span>
                  <div className="w-full flex-1 flex items-end justify-center">
                    <span
                      className="w-full max-w-[44px] rounded-t-xl transition-all duration-200"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor:
                          bucket.total === 0
                            ? '#E2E8F0'
                            : isSelected
                              ? '#2563EB'
                              : '#93C5FD',
                      }}
                    />
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      isSelected ? 'text-blue-700' : 'text-slate-500'
                    }`}
                  >
                    {bucket.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Category quick legend summary */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>{CATEGORIES.length} tracked categories</span>
            <button
              type="button"
              onClick={() => onFilterCategoryInOverview('All')}
              className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              View expense list
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* Cartoon Guide to Smart Student Budget Handling */}
      <section aria-label="Cartoon guide to smart budget handling" className="pt-2">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 font-display text-balance">
              Smart budget handling guide
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Four simple visual habits to stretch your monthly pocket money without stress
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAdd}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto min-h-[40px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Log today&apos;s spend
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <BudgetTipCard
            imageSrc={CARTOON_BUDGET_SAVING}
            imageAlt="Cartoon student happily dropping a gold coin into a smiling piggy bank"
            bgTint="#F0F4FA"
            kicker="Habit 1 · Pay yourself first"
            title="Keep 20% aside before spending"
            description="As soon as your monthly pocket money arrives, move a small slice into savings first. Treat whatever remains as your true spending limit so you always end the month with a cushion."
            statLabel="Suggested 20% monthly saving"
            statValue={formatINR(savingsGoal)}
          />

          <BudgetTipCard
            imageSrc={CARTOON_NEEDS_WANTS}
            imageAlt="Cartoon student holding a scale balancing textbooks and lunch with headphones and movie tickets"
            bgTint="#EEF4FF"
            kicker="Habit 2 · Needs vs wants"
            title="Balance essentials and fun"
            description="Food, Travel, and Study keep college life running smoothly. Shopping, Fun, and extras are great in moderation—aim to keep essentials around 60–70% of your spend."
            statLabel="Essentials spent this month"
            statValue={formatINR(needsWants.needs)}
            extraBar={{
              leftLabel: 'Essentials',
              leftPct: needsWants.needsPct,
              leftColor: CATEGORY_META[Category.Study].color,
              rightLabel: 'Lifestyle',
              rightPct: needsWants.wantsPct,
              rightColor: CATEGORY_META[Category.Shopping].color,
            }}
          />

          <BudgetTipCard
            imageSrc={CARTOON_TRACK_DAILY}
            imageAlt="Cartoon college student with backpack checking a colorful chart on their phone while holding a coffee cup"
            bgTint="#F3F6FB"
            kicker="Habit 3 · Log small spends fast"
            title="Small daily snacks add up quietly"
            description="A ₹50 chai or ₹80 auto ride feels tiny on its own, yet doing it daily quietly drains half a budget. Logging expenses right when you pay keeps surprises away."
            statLabel="Your daily average right now"
            statValue={`${formatINR(Math.round(dailyAvg))}/day`}
          />

          <BudgetTipCard
            imageSrc={CARTOON_SMART_ALERT}
            imageAlt="Cartoon piggy bank wearing round glasses beside a calendar, pie chart, and growing coin stack"
            bgTint="#ECF9F6"
            kicker="Habit 4 · Weekly check-in"
            title="Split your budget into 4 weeks"
            description="Monthly numbers are hard to feel on day one. Break your pocket money into four weekly mini-budgets and peek at the graphs above every Sunday night."
            statLabel="Weekly mini-budget target"
            statValue={`${formatINR(Math.round(weeklyBudget))}/week`}
          />
        </div>
      </section>
    </div>
  );
}
