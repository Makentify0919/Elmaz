import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  addCalendarDays,
  formatKazakhDate,
  MAX_NOTE_LENGTH,
} from '../utils/tracker';

interface DayNoteModalProps {
  dayIndex: number | null;
  startDateObj: Date;
  initialDone: boolean;
  initialNote: string;
  onSave: (dayIndex: number, done: boolean, note: string) => void;
  onClose: () => void;
}

export function DayNoteModal({
  dayIndex,
  startDateObj,
  initialDone,
  initialNote,
  onSave,
  onClose,
}: DayNoteModalProps) {
  const [done, setDone] = useState(initialDone);
  const [note, setNote] = useState(initialNote);

  useEffect(() => {
    setDone(initialDone);
    setNote(initialNote);
  }, [dayIndex, initialDone, initialNote]);

  useEffect(() => {
    if (dayIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dayIndex, onClose]);

  if (dayIndex === null) return null;

  const dayDate = addCalendarDays(startDateObj, dayIndex);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/55 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-modal-title"
    >
      <div className="animate-sheet-up bg-white dark:bg-[#131A1C] border-t sm:border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl w-full sm:max-w-sm p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl">
        <div
          className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-4 sm:hidden"
          aria-hidden="true"
        />

        <div className="flex items-start justify-between gap-2 mb-4">
          <div>
            <h3 id="day-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {dayIndex + 1}-күн
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {formatKazakhDate(dayDate)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Жабу"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setDone((prev) => !prev)}
          className={`w-full min-h-[44px] py-2.5 px-4 rounded-xl text-sm font-medium border transition-colors mb-4 flex items-center justify-center gap-2 ${
            done
              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
              : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F10] text-slate-700 dark:text-slate-300 hover:border-emerald-500/60'
          }`}
        >
          {done && <Check className="w-4 h-4 shrink-0" />}
          <span>{done ? 'Аяқталды (басып өшіру)' : 'Аяқталды деп белгілеу'}</span>
        </button>

        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="modalNoteInput"
            className="text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Күнделік жазбасы
          </label>
          <span className="text-xs text-slate-400 tabular-nums">
            {note.length}/{MAX_NOTE_LENGTH}
          </span>
        </div>

        <textarea
          id="modalNoteInput"
          rows={3}
          maxLength={MAX_NOTE_LENGTH}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Бүгінгі нәтиже немесе ниет..."
          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#0B0F10] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none focus:border-emerald-500 resize-none"
        />

        <div className="flex items-center justify-end gap-2 mt-4">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Жабу
          </button>
          <button
            type="button"
            onClick={() => onSave(dayIndex, done, note)}
            className="min-h-[40px] px-5 py-2 rounded-xl text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
          >
            Сақтау
          </button>
        </div>
      </div>
    </div>
  );
}
