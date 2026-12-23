import { useEffect, useState } from 'react';
import { parseLocalDate } from '../utils/tracker';

interface CountdownRingCardProps {
  endDate: string;
  passedCount: number;
  remainingCount: number;
  totalDays: number;
  goalsAveragePct: number;
}

const RING_RADIUS = 96;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function formatRemainingTimer(endIso: string): string {
  const end = parseLocalDate(endIso);
  let diffMs = end.getTime() - Date.now();
  if (diffMs <= 0) {
    return 'Рамазан айы аяқталды · Ораза айт қабыл болсын!';
  }
  const days = Math.floor(diffMs / 86_400_000);
  diffMs -= days * 86_400_000;
  const hours = Math.floor(diffMs / 3_600_000);
  diffMs -= hours * 3_600_000;
  const mins = Math.floor(diffMs / 60_000);
  diffMs -= mins * 60_000;
  const secs = Math.floor(diffMs / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${days}к · ${pad(hours)}с : ${pad(mins)}м : ${pad(secs)}с`;
}

export function CountdownRingCard({
  endDate,
  passedCount,
  remainingCount,
  totalDays,
  goalsAveragePct,
}: CountdownRingCardProps) {
  const [liveText, setLiveText] = useState(() => formatRemainingTimer(endDate));

  useEffect(() => {
    setLiveText(formatRemainingTimer(endDate));
    const id = window.setInterval(() => {
      setLiveText(formatRemainingTimer(endDate));
    }, 1000);
    return () => window.clearInterval(id);
  }, [endDate]);

  const pct = Math.min(100, (passedCount / Math.max(1, totalDays)) * 100);
  const dashOffset = RING_CIRCUMFERENCE - (pct / 100) * RING_CIRCUMFERENCE;

  return (
    <section className="lg:col-span-5 bg-white dark:bg-[#131A1C] border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-6 flex flex-col items-center justify-between h-full">
      <div className="relative w-52 h-52 sm:w-56 sm:h-56 flex items-center justify-center my-2">
        <svg className="w-full h-full" viewBox="0 0 220 220" aria-label="Уақыт барысы">
          <circle
            className="stroke-slate-100 dark:stroke-slate-800"
            strokeWidth="11"
            fill="transparent"
            r={RING_RADIUS}
            cx="110"
            cy="110"
          />
          <circle
            className="progress-ring__circle stroke-emerald-500"
            strokeWidth="11"
            strokeLinecap="round"
            fill="transparent"
            r={RING_RADIUS}
            cx="110"
            cy="110"
            strokeDasharray={`${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Рамазан соңына
          </span>
          <span className="text-6xl font-light tracking-tight leading-none mt-1.5 tabular-nums text-slate-900 dark:text-slate-50">
            {remainingCount}
          </span>
          <span className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            күн қалды
          </span>
          <span className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {pct.toFixed(1)}% өтті
          </span>
        </div>
      </div>

      <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-mono tabular-nums text-center mb-5 min-h-[20px]">
        {liveText}
      </div>

      <div className="w-full grid grid-cols-3 gap-2 pt-4 border-t border-slate-100 dark:border-slate-800/80 text-center">
        <div>
          <div className="text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {passedCount}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Өткен күн</div>
        </div>
        <div className="border-x border-slate-100 dark:border-slate-800/80">
          <div className="text-xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {remainingCount}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Қалған күн</div>
        </div>
        <div>
          <div className="text-xl font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
            {goalsAveragePct.toFixed(0)}%
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Жалпы орындау</div>
        </div>
      </div>
    </section>
  );
}
