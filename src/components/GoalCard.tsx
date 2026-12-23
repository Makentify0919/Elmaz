import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { GoalDefinition } from '../utils/tracker';

interface GoalCardProps {
  goal: GoalDefinition;
  current: number;
  daysForPace: number;
  onAdjust: (goalId: string, delta: number) => void;
}

const CARD_RADIUS = 40;
const CARD_CIRC = 2 * Math.PI * CARD_RADIUS;

export function GoalCard({ goal, current, daysForPace, onAdjust }: GoalCardProps) {
  const [inputValue, setInputValue] = useState('');

  const safeCurrent = Math.max(0, Math.min(goal.target, current));
  const pct = Math.min(100, (safeCurrent / goal.target) * 100);
  const left = Math.max(0, goal.target - safeCurrent);
  const isComplete = left === 0;
  const pace = left / Math.max(1, daysForPace);
  const paceLabel = isComplete
    ? 'Орындалды'
    : `~${pace < 10 ? pace.toFixed(1) : Math.ceil(pace)} ${goal.unit}/күн`;

  const dashOffset = CARD_CIRC - (pct / 100) * CARD_CIRC;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(inputValue, 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      onAdjust(goal.id, parsed);
      setInputValue('');
    }
  };

  return (
    <article className="bg-white dark:bg-[#131A1C] border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-5 flex flex-col justify-between gap-4 transition-transform duration-200 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold tracking-tight leading-snug text-slate-900 dark:text-slate-100">
            {goal.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2" title={goal.subtitle}>
            {goal.subtitle}
          </p>
        </div>

        <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full" viewBox="0 0 100 100" aria-hidden="true">
            <circle
              className="stroke-slate-100 dark:stroke-slate-800"
              strokeWidth="8"
              fill="transparent"
              r={CARD_RADIUS}
              cx="50"
              cy="50"
            />
            <circle
              className="progress-ring__circle"
              stroke={goal.color}
              strokeWidth="8"
              strokeLinecap="round"
              fill="transparent"
              r={CARD_RADIUS}
              cx="50"
              cy="50"
              strokeDasharray={`${CARD_CIRC} ${CARD_CIRC}`}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {pct.toFixed(0)}%
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-xs pt-3 border-t border-slate-100 dark:border-slate-800/80">
        <span className="font-medium tabular-nums">
          <span className="text-slate-900 dark:text-white">{safeCurrent.toLocaleString('ru-RU')}</span>
          <span className="text-slate-400 dark:text-slate-500">
            {' '}
            / {goal.target.toLocaleString('ru-RU')} {goal.unit}
          </span>
        </span>

        <span
          className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums whitespace-nowrap ${
            isComplete
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {isComplete && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
          {paceLabel}
        </span>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onAdjust(goal.id, -1)}
          disabled={safeCurrent === 0}
          aria-label={`${goal.title}: 1 азайту`}
          className="min-h-[40px] min-w-[44px] px-2.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-[#0B0F10] text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 disabled:opacity-40 disabled:pointer-events-none transition-colors active:scale-95 tabular-nums whitespace-nowrap"
        >
          −1
        </button>
        {goal.steps.map((step) => (
          <button
            key={step}
            type="button"
            onClick={() => onAdjust(goal.id, step)}
            disabled={isComplete}
            className="flex-1 min-h-[40px] px-2 rounded-xl text-xs font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 disabled:opacity-40 disabled:pointer-events-none transition-colors active:scale-95 tabular-nums whitespace-nowrap"
          >
            +{step}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={goal.target}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Сан енгіз..."
          aria-label={`${goal.title} санын енгізу`}
          className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-slate-50 dark:bg-[#0B0F10] border border-slate-200 dark:border-slate-700/80 text-sm sm:text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-emerald-500 tabular-nums"
        />
        <button
          type="submit"
          className="min-h-[40px] px-4 rounded-xl text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity active:scale-95 shrink-0 whitespace-nowrap"
        >
          Қосу
        </button>
      </form>
    </article>
  );
}
