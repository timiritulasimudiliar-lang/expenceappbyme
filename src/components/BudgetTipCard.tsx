import { useState } from 'react';
import { PiggyBank } from 'lucide-react';

interface BudgetTipCardProps {
  imageSrc: string;
  imageAlt: string;
  bgTint: string;
  kicker: string;
  title: string;
  description: string;
  statLabel: string;
  statValue: string;
  extraBar?: {
    leftLabel: string;
    leftPct: number;
    leftColor: string;
    rightLabel: string;
    rightPct: number;
    rightColor: string;
  };
}

export function BudgetTipCard({
  imageSrc,
  imageAlt,
  bgTint,
  kicker,
  title,
  description,
  statLabel,
  statValue,
  extraBar,
}: BudgetTipCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <article className="bg-white rounded-3xl overflow-hidden shadow-[0_2px_16px_rgba(15,23,42,0.05)] flex flex-col h-full">
      <div
        className="relative aspect-[4/3] w-full overflow-hidden flex items-center justify-center"
        style={{ backgroundColor: bgTint }}
      >
        {imgFailed ? (
          <div className="flex flex-col items-center justify-center gap-2 text-slate-500 p-6 text-center">
            <PiggyBank className="w-10 h-10 text-blue-600" />
            <span className="text-sm font-semibold text-slate-700">{title}</span>
          </div>
        ) : (
          <img
            src={imageSrc}
            alt={imageAlt}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
          />
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <p className="text-xs font-semibold text-blue-700">{kicker}</p>
        <h3 className="text-lg font-bold text-slate-900 font-display mt-1 leading-snug">
          {title}
        </h3>
        <p className="text-sm text-slate-600 mt-2 leading-relaxed">
          {description}
        </p>

        {extraBar && (
          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5 tabular-nums">
              <span>
                {extraBar.leftLabel}: {extraBar.leftPct}%
              </span>
              <span>
                {extraBar.rightLabel}: {extraBar.rightPct}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${extraBar.leftPct}%`,
                  backgroundColor: extraBar.leftColor,
                }}
              />
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${extraBar.rightPct}%`,
                  backgroundColor: extraBar.rightColor,
                }}
              />
            </div>
          </div>
        )}

        <div className="mt-auto pt-4 flex items-baseline justify-between gap-2 border-t border-slate-100">
          <span className="text-xs font-medium text-slate-500">{statLabel}</span>
          <span className="text-sm font-bold text-slate-900 tabular-nums font-display">
            {statValue}
          </span>
        </div>
      </div>
    </article>
  );
}
