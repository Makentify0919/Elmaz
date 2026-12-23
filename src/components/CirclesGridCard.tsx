import {
  addCalendarDays,
  checkDayCompleted,
  formatKazakhDate,
  type ViewMode,
} from '../utils/tracker';

interface CirclesGridCardProps {
  startDateObj: Date;
  totalDays: number;
  elapsedDays: number;
  viewMode: ViewMode;
  manualOverrides: Record<string, boolean>;
  notes: Record<string, string>;
  onChangeViewMode: (mode: ViewMode) => void;
  onSelectDay: (dayIndex: number) => void;
}

export function CirclesGridCard({
  startDateObj,
  totalDays,
  elapsedDays,
  viewMode,
  manualOverrides,
  notes,
  onChangeViewMode,
  onSelectDay,
}: CirclesGridCardProps) {
  const totalWeeks = Math.ceil(totalDays / 7);

  return (
    <section className="lg:col-span-7 bg-white dark:bg-[#131A1C] border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-5 sm:p-6 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div
          className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-[#0B0F10] border border-slate-200/70 dark:border-slate-800"
          role="tablist"
          aria-label="Көріністі ауыстыру"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'days'}
            onClick={() => onChangeViewMode('days')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
              viewMode === 'days'
                ? 'bg-white dark:bg-[#131A1C] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Күндер ({totalDays})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'weeks'}
            onClick={() => onChangeViewMode('weeks')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
              viewMode === 'weeks'
                ? 'bg-white dark:bg-[#131A1C] text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Апталар ({totalWeeks})
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
            Өтті
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-emerald-500" aria-hidden="true" />
            Бүгін
          </span>
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-full border border-slate-300 dark:border-slate-700" aria-hidden="true" />
            Қалды
          </span>
        </div>
      </div>

      {viewMode === 'days' ? (
        <div className="grid grid-cols-7 sm:grid-cols-10 gap-1.5 sm:gap-2 justify-items-center my-auto py-2">
          {Array.from({ length: totalDays }, (_, i) => {
            const done = checkDayCompleted(i, elapsedDays, manualOverrides);
            const isToday = i === elapsedDays;
            const note = notes[String(i)] ?? '';
            const hasNote = Boolean(note.trim());
            const dayDate = addCalendarDays(startDateObj, i);

            let stateClass =
              'bg-transparent text-slate-500 dark:text-slate-500 border border-slate-300 dark:border-slate-700 hover:border-emerald-500/70';
            if (done) {
              stateClass = 'bg-emerald-500/90 text-white border border-emerald-500';
            } else if (isToday) {
              stateClass =
                'today-pulse bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-2 border-emerald-500 font-semibold';
            }

            return (
              <button
                key={i}
                type="button"
                onClick={() => onSelectDay(i)}
                title={`${i + 1}-күн · ${formatKazakhDate(dayDate)}${hasNote ? `\n${note}` : ''}`}
                aria-label={`${i + 1}-күн, ${formatKazakhDate(dayDate)}${done ? ', орындалды' : ''}`}
                className={`circle-node relative w-9 h-9 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-[11px] sm:text-[10px] font-medium tabular-nums select-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${stateClass}`}
              >
                {i + 1}
                {hasNote && (
                  <span
                    className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-white dark:ring-[#131A1C]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-7 gap-3 justify-items-center my-auto py-4">
          {Array.from({ length: totalWeeks }, (_, w) => {
            const wStart = w * 7;
            const wEnd = Math.min(totalDays - 1, wStart + 6);
            const count = wEnd - wStart + 1;
            let doneCount = 0;
            for (let d = wStart; d <= wEnd; d++) {
              if (checkDayCompleted(d, elapsedDays, manualOverrides)) doneCount++;
            }
            const isCurrent = elapsedDays >= wStart && elapsedDays <= wEnd;
            const allDone = doneCount === count;

            let stateClass =
              'bg-transparent text-slate-500 dark:text-slate-400 border-2 border-slate-300 dark:border-slate-700 hover:border-emerald-500/70';
            if (allDone) {
              stateClass = 'bg-emerald-500 text-white border-2 border-emerald-500';
            } else if (isCurrent || doneCount > 0) {
              stateClass =
                'today-pulse bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-2 border-emerald-500';
            }

            return (
              <button
                key={w}
                type="button"
                onClick={() => onSelectDay(isCurrent ? elapsedDays : wStart)}
                aria-label={`${w + 1}-апта: ${doneCount} / ${count} күн`}
                className={`circle-node w-14 h-14 sm:w-12 sm:h-12 rounded-full flex flex-col items-center justify-center text-xs font-semibold tabular-nums cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${stateClass}`}
              >
                <span>{w + 1}</span>
                <span className="text-[10px] font-normal opacity-85">
                  {doneCount}/{count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <p className="text-xs text-slate-500 dark:text-slate-400 text-center mt-3">
        Кез келген шеңберді басып, оны белгілеңіз немесе жазба қалдырыңыз
      </p>
    </section>
  );
}
