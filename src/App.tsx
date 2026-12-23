import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Check, Moon, Settings, Sun } from 'lucide-react';
import { ELMAS_GOALS } from './data/goals';
import { useTrackerSync } from './hooks/useTrackerSync';
import {
  checkDayCompleted,
  computeDaysMeta,
  formatKazakhDate,
  ISO_DATE_PATTERN,
} from './utils/tracker';
import { CountdownRingCard } from './components/CountdownRingCard';
import { CirclesGridCard } from './components/CirclesGridCard';
import { GoalCard } from './components/GoalCard';
import { DayNoteModal } from './components/DayNoteModal';
import { SyncBackupBar } from './components/SyncBackupBar';

interface ToastState {
  message: string;
  tone: 'success' | 'error';
}

export default function App() {
  const {
    state,
    user,
    authReady,
    syncStatus,
    syncError,
    isAuthBusy,
    adjustGoalProgress,
    saveDayDetails,
    toggleTheme,
    setViewMode,
    updateStartDate,
    updateEndDate,
    resetDates,
    importFullState,
    signInWithGoogle,
    signOutUser,
  } = useTrackerSync();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeDayIndex, setActiveDayIndex] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const meta = useMemo(
    () => computeDaysMeta(state.startDate, state.endDate),
    [state.startDate, state.endDate],
  );

  const passedCount = useMemo(() => {
    let count = 0;
    for (let i = 0; i < meta.totalDays; i++) {
      if (checkDayCompleted(i, meta.elapsedDays, state.manualOverrides)) count++;
    }
    return count;
  }, [meta.totalDays, meta.elapsedDays, state.manualOverrides]);

  const remainingCount = Math.max(0, meta.totalDays - passedCount);
  const daysForPace = Math.max(1, meta.remainingDays);

  const goalsAveragePct = useMemo(() => {
    if (ELMAS_GOALS.length === 0) return 0;
    let sum = 0;
    for (const goal of ELMAS_GOALS) {
      const current = Math.max(0, Number(state.progress[goal.id]) || 0);
      sum += Math.min(100, (current / goal.target) * 100);
    }
    return sum / ELMAS_GOALS.length;
  }, [state.progress]);

  const handleExportJson = useCallback(() => {
    try {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      const filename = `elmas-backup-${yyyy}-${mm}-${dd}.json`;

      const payload = {
        app: 'ELMAS Ramadan 2027 Tracker',
        version: 1,
        exportedAt: now.toISOString(),
        data: state,
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast(`Резервтік көшірме сақталды: ${filename}`, 'success');
    } catch {
      showToast('Экспорттау кезінде қате пайда болды.', 'error');
    }
  }, [state, showToast]);

  const handleImportFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(String(ev.target?.result)) as Record<string, unknown>;
          const candidate =
            parsed && typeof parsed === 'object' && parsed.data && typeof parsed.data === 'object'
              ? (parsed.data as Record<string, unknown>)
              : parsed;

          if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
            throw new Error('Invalid JSON structure');
          }

          const hasValidKey =
            (typeof candidate.startDate === 'string' && ISO_DATE_PATTERN.test(candidate.startDate)) ||
            (typeof candidate.endDate === 'string' && ISO_DATE_PATTERN.test(candidate.endDate)) ||
            Boolean(candidate.progress && typeof candidate.progress === 'object') ||
            Boolean(candidate.manualOverrides && typeof candidate.manualOverrides === 'object') ||
            Boolean(candidate.notes && typeof candidate.notes === 'object');

          if (!hasValidKey) {
            throw new Error('Missing expected keys');
          }

          const ok = importFullState(candidate);
          if (!ok) throw new Error('Import rejected');
          showToast('Деректер сәтті жүктелді!', 'success');
        } catch {
          showToast('Қате: JSON файлы жарамсыз немесе бүлінген.', 'error');
        }
      };
      reader.onerror = () => {
        showToast('Файлды оқу кезінде қате пайда болды.', 'error');
      };
      reader.readAsText(file, 'utf-8');
    },
    [importFullState, showToast],
  );

  const activeDayDone =
    activeDayIndex !== null
      ? checkDayCompleted(activeDayIndex, meta.elapsedDays, state.manualOverrides)
      : false;
  const activeDayNote =
    activeDayIndex !== null ? (state.notes[String(activeDayIndex)] ?? '') : '';

  return (
    <div className="min-h-screen bg-[#F4F3EE] text-slate-800 dark:bg-[#0B0F10] dark:text-slate-100 flex flex-col items-center px-4 sm:px-6 py-5 sm:py-9">
      <div className="w-full max-w-6xl flex flex-col gap-5 sm:gap-7">
        {/* Top Header */}
        <header className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-amber-600 dark:text-amber-400 mb-1.5">
              ELMAS деңгейі · 3 ай
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight text-slate-900 dark:text-slate-50 text-balance">
              3 Айлық Мақсаттар — Рамазан соңына дейін
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1.5">
              {formatKazakhDate(meta.start)} — {formatKazakhDate(meta.end)} · {meta.totalDays} күн
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              aria-expanded={settingsOpen}
              aria-label="Күндерді баптау"
              title="Күндерді баптау"
              className={`min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full bg-white dark:bg-[#131A1C] border transition-colors ${
                settingsOpen
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-emerald-500/60'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Тақырыпты ауыстыру"
              title="Тақырыпты ауыстыру"
              className="min-w-[42px] min-h-[42px] flex items-center justify-center rounded-full bg-white dark:bg-[#131A1C] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-emerald-500/60 transition-colors"
            >
              {state.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        {/* Collapsible Date Settings */}
        {settingsOpen && (
          <section className="animate-sheet-up bg-white dark:bg-[#131A1C] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-4 sm:p-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div>
                <label
                  htmlFor="startDateInput"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Басталу күні
                </label>
                <input
                  id="startDateInput"
                  type="date"
                  value={state.startDate}
                  onChange={(e) => updateStartDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#0B0F10] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label
                  htmlFor="endDateInput"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                >
                  Аяқталу күні (Рамазан соңы)
                </label>
                <input
                  id="endDateInput"
                  type="date"
                  value={state.endDate}
                  onChange={(e) => updateEndDate(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 dark:bg-[#0B0F10] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-emerald-500"
                />
              </div>
              <button
                type="button"
                onClick={resetDates}
                className="min-h-[42px] px-4 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                Күндерді қалпына келтіру
              </button>
            </div>
          </section>
        )}

        {/* Cloud Sync & JSON Backup Bar */}
        <SyncBackupBar
          user={user}
          authReady={authReady}
          syncStatus={syncStatus}
          syncError={syncError}
          isAuthBusy={isAuthBusy}
          onSignIn={() => void signInWithGoogle()}
          onSignOut={() => void signOutUser()}
          onExportJson={handleExportJson}
          onImportFile={handleImportFile}
        />

        {/* Balanced Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <CountdownRingCard
            endDate={state.endDate}
            passedCount={passedCount}
            remainingCount={remainingCount}
            totalDays={meta.totalDays}
            goalsAveragePct={goalsAveragePct}
          />
          <CirclesGridCard
            startDateObj={meta.start}
            totalDays={meta.totalDays}
            elapsedDays={meta.elapsedDays}
            viewMode={state.viewMode}
            manualOverrides={state.manualOverrides}
            notes={state.notes}
            onChangeViewMode={setViewMode}
            onSelectDay={setActiveDayIndex}
          />
        </div>

        {/* Goals Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pt-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              ELMAS мақсаттары
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Әр мақсаттың жеке шеңбері және қалған күндерге шаққандағы тәуліктік қарқыны
            </p>
          </div>
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
            Қалған уақыт: {daysForPace} күн
          </p>
        </div>

        {/* Goals Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {ELMAS_GOALS.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              current={Number(state.progress[goal.id]) || 0}
              daysForPace={daysForPace}
              onAdjust={adjustGoalProgress}
            />
          ))}
        </section>

        {/* Quiet Footer */}
        <footer className="text-center text-xs text-slate-500 dark:text-slate-500 pt-2 pb-6">
          Аллаһ жеңілдігін берсін · Google арқылы кіріп iPhone, iPad және ноутбукта қатар қолданыңыз
        </footer>
      </div>

      {/* Day Note Modal / Mobile Bottom Sheet */}
      <DayNoteModal
        dayIndex={activeDayIndex}
        startDateObj={meta.start}
        initialDone={activeDayDone}
        initialNote={activeDayNote}
        onSave={(idx, done, note) => {
          saveDayDetails(idx, done, note);
          setActiveDayIndex(null);
        }}
        onClose={() => setActiveDayIndex(null)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 left-5 sm:left-auto z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl text-xs sm:text-sm font-medium border shadow-lg ${
            toast.tone === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/95 text-rose-700 dark:text-rose-200 border-rose-200 dark:border-rose-800'
              : 'bg-emerald-50 dark:bg-emerald-950/95 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800'
          }`}
        >
          {toast.tone === 'error' ? (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          ) : (
            <Check className="w-4 h-4 shrink-0" />
          )}
          <span className="truncate">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
