import { useRef } from 'react';
import type { User } from 'firebase/auth';
import {
  Cloud,
  CloudOff,
  Download,
  LogIn,
  LogOut,
  RefreshCw,
  Upload,
} from 'lucide-react';
import type { SyncStatus } from '../hooks/useTrackerSync';

interface SyncBackupBarProps {
  user: User | null;
  authReady: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  isAuthBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onExportJson: () => void;
  onImportFile: (file: File) => void;
}

export function SyncBackupBar({
  user,
  authReady,
  syncStatus,
  syncError,
  isAuthBusy,
  onSignIn,
  onSignOut,
  onExportJson,
  onImportFile,
}: SyncBackupBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  let statusHeadline = 'Жергілікті режим';
  let statusDetail = 'iPhone, iPad және ноутбукта синхрондау үшін Google арқылы кіріңіз';
  let statusTone = 'text-slate-700 dark:text-slate-200';
  let iconWrap = 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400';

  if (syncStatus === 'connecting') {
    statusHeadline = 'Бұлтқа қосылуда...';
    statusDetail = user?.email ?? 'Деректер жүктелуде';
    statusTone = 'text-amber-700 dark:text-amber-400';
    iconWrap = 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
  } else if (syncStatus === 'saving') {
    statusHeadline = 'Бұлтқа сақталуда...';
    statusDetail = user?.email ?? 'Өзгерістер жіберілуде';
    statusTone = 'text-emerald-700 dark:text-emerald-400';
    iconWrap = 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
  } else if (syncStatus === 'synced') {
    statusHeadline = 'Барлық құрылғыда синхрондалған';
    statusDetail = user?.email ?? 'Автосақтау белсенді';
    statusTone = 'text-emerald-700 dark:text-emerald-400';
    iconWrap = 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
  } else if (syncStatus === 'error') {
    statusHeadline = 'Синхрондау қатесі';
    statusDetail = syncError ?? 'Өзгерістер осы құрылғыда сақталды';
    statusTone = 'text-rose-700 dark:text-rose-400';
    iconWrap = 'bg-rose-500/10 text-rose-600 dark:text-rose-400';
  } else if (syncError) {
    statusDetail = syncError;
    statusTone = 'text-rose-700 dark:text-rose-400';
  }

  return (
    <section
      aria-label="Синхрондау және резервтік көшірме"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#131A1C] border border-slate-200/80 dark:border-slate-800/80 rounded-2xl px-4 py-3.5"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconWrap}`}>
          {syncStatus === 'saving' || syncStatus === 'connecting' ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : syncStatus === 'error' ? (
            <CloudOff className="w-4 h-4" />
          ) : (
            <Cloud className="w-4 h-4" />
          )}
        </div>
        <div className="min-w-0">
          <p className={`text-xs font-semibold truncate ${statusTone}`}>{statusHeadline}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">{statusDetail}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {authReady && !user && (
          <button
            type="button"
            onClick={onSignIn}
            disabled={isAuthBusy}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-xl text-xs font-medium bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" />
            <span>{isAuthBusy ? 'Кіруде...' : 'Google арқылы кіру'}</span>
          </button>
        )}

        {user && (
          <button
            type="button"
            onClick={onSignOut}
            disabled={isAuthBusy}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-[#0B0F10] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Шығу</span>
          </button>
        )}

        <button
          type="button"
          onClick={onExportJson}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-[#0B0F10] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-emerald-500/60 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Экспорт</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (fileInputRef.current) {
              fileInputRef.current.value = '';
              fileInputRef.current.click();
            }
          }}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-[#0B0F10] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-emerald-500/60 transition-colors whitespace-nowrap shrink-0"
        >
          <Upload className="w-3.5 h-3.5 shrink-0" />
          <span>Импорт</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportFile(file);
          }}
        />
      </div>
    </section>
  );
}
