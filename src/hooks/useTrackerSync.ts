import { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import { ELMAS_GOALS } from '../data/goals';
import {
  DEFAULT_STATE,
  readLocalState,
  sanitizeNotes,
  sanitizeOverrides,
  sanitizeProgressMap,
  sanitizeTrackerState,
  writeLocalState,
  type ThemeMode,
  type TrackerState,
  type ViewMode,
} from '../utils/tracker';

export type SyncStatus = 'local' | 'connecting' | 'synced' | 'saving' | 'error';

export function useTrackerSync() {
  const [state, setState] = useState<TrackerState>(() => readLocalState(ELMAS_GOALS));
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isAuthBusy, setIsAuthBusy] = useState(false);

  const stateRef = useRef<TrackerState>(state);
  const hasRemoteDocRef = useRef(false);
  const needsSeedRef = useRef<string | null>(null);
  const [seedTick, setSeedTick] = useState(0);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Apply dark class to <html> whenever theme changes
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.theme === 'dark');
  }, [state.theme]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        hasRemoteDocRef.current = false;
        needsSeedRef.current = null;
        setSyncStatus('local');
        setSyncError(null);
      }
    });
    return unsubscribe;
  }, []);

  const uid = user?.uid ?? null;

  // Real-time Firestore listener for cross-device sync (iPhone, iPad, laptop)
  useEffect(() => {
    if (!authReady || !uid) return;

    const docPath = `users/${uid}/tracker/state`;
    const docRef = doc(db, 'users', uid, 'tracker', 'state');
    setSyncStatus('connecting');
    setSyncError(null);

    const unsubscribe = onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          hasRemoteDocRef.current = true;
          needsSeedRef.current = null;
          const sanitized = sanitizeTrackerState(snap.data(), ELMAS_GOALS, stateRef.current);
          stateRef.current = sanitized;
          setState(sanitized);
          writeLocalState(sanitized);
          setSyncStatus('synced');
          setSyncError(null);
        } else {
          hasRemoteDocRef.current = false;
          needsSeedRef.current = uid;
          setSeedTick((t) => t + 1);
        }
      },
      (error) => {
        setSyncStatus('error');
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.toLowerCase().includes('quota exceeded')) {
          setSyncError('Бұлттық лимит аяқталды. Деректер осы құрылғыда сақталады.');
        } else {
          setSyncError('Бұлтқа қосылу кезінде қате пайда болды.');
        }
        try {
          handleFirestoreError(error, OperationType.GET, docPath);
        } catch {
          // Error already logged structurally; keep UI usable with local state
        }
      },
    );

    return unsubscribe;
  }, [authReady, uid]);

  // Create initial cloud document outside onSnapshot callback when first signing in
  useEffect(() => {
    if (!uid || needsSeedRef.current !== uid) return;
    needsSeedRef.current = null;

    const docPath = `users/${uid}/tracker/state`;
    const docRef = doc(db, 'users', uid, 'tracker', 'state');
    const current = stateRef.current;

    const seedCloudDoc = async () => {
      try {
        setSyncStatus('saving');
        await setDoc(docRef, {
          ownerId: uid,
          startDate: current.startDate,
          endDate: current.endDate,
          theme: current.theme,
          viewMode: current.viewMode,
          manualOverrides: sanitizeOverrides(current.manualOverrides),
          notes: sanitizeNotes(current.notes),
          progress: sanitizeProgressMap(current.progress, ELMAS_GOALS),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        hasRemoteDocRef.current = true;
        setSyncStatus('synced');
        setSyncError(null);
      } catch (error) {
        setSyncStatus('error');
        setSyncError('Бастапқы деректерді бұлтқа сақтау сәтсіз болды.');
        try {
          handleFirestoreError(error, OperationType.CREATE, docPath);
        } catch {
          // Logged structurally
        }
      }
    };

    void seedCloudDoc();
  }, [uid, seedTick]);

  // Shared helper to push targeted updates (matches action-based firestore.rules)
  const commitCloudPatch = useCallback(
    async (fullState: TrackerState, patch: Record<string, unknown>) => {
      const currentUid = auth.currentUser?.uid;
      if (!currentUid) return;

      const docPath = `users/${currentUid}/tracker/state`;
      const docRef = doc(db, 'users', currentUid, 'tracker', 'state');

      try {
        setSyncStatus('saving');
        setSyncError(null);
        if (!hasRemoteDocRef.current) {
          await setDoc(docRef, {
            ownerId: currentUid,
            startDate: fullState.startDate,
            endDate: fullState.endDate,
            theme: fullState.theme,
            viewMode: fullState.viewMode,
            manualOverrides: sanitizeOverrides(fullState.manualOverrides),
            notes: sanitizeNotes(fullState.notes),
            progress: sanitizeProgressMap(fullState.progress, ELMAS_GOALS),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          hasRemoteDocRef.current = true;
        } else {
          await updateDoc(docRef, {
            ...patch,
            updatedAt: serverTimestamp(),
          });
        }
        setSyncStatus('synced');
      } catch (error) {
        setSyncStatus('error');
        const msg = error instanceof Error ? error.message : String(error);
        if (msg.toLowerCase().includes('quota exceeded')) {
          setSyncError('Бұлттық лимит аяқталды. Өзгерістер жергілікті сақталды.');
        } else {
          setSyncError('Бұлтқа сақтау кезінде қате. Қайталап көріңіз.');
        }
        try {
          handleFirestoreError(error, OperationType.UPDATE, docPath);
        } catch {
          // Logged structurally
        }
      }
    },
    [],
  );

  const adjustGoalProgress = useCallback(
    (goalId: string, delta: number) => {
      const def = ELMAS_GOALS.find((g) => g.id === goalId);
      if (!def) return;
      const prev = stateRef.current;
      const currentValue = Number(prev.progress[goalId]) || 0;
      const nextValue = Math.max(0, Math.min(def.target, currentValue + delta));
      if (nextValue === currentValue) return;

      const nextProgress = sanitizeProgressMap(
        { ...prev.progress, [goalId]: nextValue },
        ELMAS_GOALS,
      );
      const nextState: TrackerState = { ...prev, progress: nextProgress };
      stateRef.current = nextState;
      setState(nextState);
      writeLocalState(nextState);
      void commitCloudPatch(nextState, { progress: nextProgress });
    },
    [commitCloudPatch],
  );

  const saveDayDetails = useCallback(
    (dayIndex: number, done: boolean, noteText: string) => {
      const prev = stateRef.current;
      const key = String(dayIndex);
      const nextOverrides = sanitizeOverrides({
        ...prev.manualOverrides,
        [key]: done,
      });

      const draftNotes = { ...prev.notes };
      const trimmed = noteText.trim();
      if (trimmed) {
        draftNotes[key] = trimmed;
      } else {
        delete draftNotes[key];
      }
      const nextNotes = sanitizeNotes(draftNotes);

      const nextState: TrackerState = {
        ...prev,
        manualOverrides: nextOverrides,
        notes: nextNotes,
      };
      stateRef.current = nextState;
      setState(nextState);
      writeLocalState(nextState);
      void commitCloudPatch(nextState, {
        manualOverrides: nextOverrides,
        notes: nextNotes,
      });
    },
    [commitCloudPatch],
  );

  const toggleTheme = useCallback(() => {
    const prev = stateRef.current;
    const nextTheme: ThemeMode = prev.theme === 'dark' ? 'light' : 'dark';
    const nextState: TrackerState = { ...prev, theme: nextTheme };
    stateRef.current = nextState;
    setState(nextState);
    writeLocalState(nextState);
    void commitCloudPatch(nextState, { theme: nextTheme });
  }, [commitCloudPatch]);

  const setViewMode = useCallback(
    (mode: ViewMode) => {
      const prev = stateRef.current;
      if (prev.viewMode === mode) return;
      const nextState: TrackerState = { ...prev, viewMode: mode };
      stateRef.current = nextState;
      setState(nextState);
      writeLocalState(nextState);
      void commitCloudPatch(nextState, { viewMode: mode });
    },
    [commitCloudPatch],
  );

  const updateStartDate = useCallback(
    (startDate: string) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) return;
      const prev = stateRef.current;
      const nextState: TrackerState = {
        ...prev,
        startDate,
        manualOverrides: {},
      };
      stateRef.current = nextState;
      setState(nextState);
      writeLocalState(nextState);
      void commitCloudPatch(nextState, {
        startDate,
        manualOverrides: {},
      });
    },
    [commitCloudPatch],
  );

  const updateEndDate = useCallback(
    (endDate: string) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(endDate)) return;
      const prev = stateRef.current;
      const nextState: TrackerState = { ...prev, endDate };
      stateRef.current = nextState;
      setState(nextState);
      writeLocalState(nextState);
      void commitCloudPatch(nextState, { endDate });
    },
    [commitCloudPatch],
  );

  const resetDates = useCallback(() => {
    const prev = stateRef.current;
    const nextState: TrackerState = {
      ...prev,
      startDate: DEFAULT_STATE.startDate,
      endDate: DEFAULT_STATE.endDate,
      manualOverrides: {},
    };
    stateRef.current = nextState;
    setState(nextState);
    writeLocalState(nextState);
    void commitCloudPatch(nextState, {
      startDate: DEFAULT_STATE.startDate,
      endDate: DEFAULT_STATE.endDate,
      manualOverrides: {},
    });
  }, [commitCloudPatch]);

  const importFullState = useCallback(
    (candidate: unknown): boolean => {
      if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
        return false;
      }
      const nextState = sanitizeTrackerState(candidate, ELMAS_GOALS, stateRef.current);
      stateRef.current = nextState;
      setState(nextState);
      writeLocalState(nextState);
      void commitCloudPatch(nextState, {
        startDate: nextState.startDate,
        endDate: nextState.endDate,
        theme: nextState.theme,
        viewMode: nextState.viewMode,
        manualOverrides: nextState.manualOverrides,
        notes: nextState.notes,
        progress: nextState.progress,
      });
      return true;
    },
    [commitCloudPatch],
  );

  const signInWithGoogle = useCallback(async () => {
    setIsAuthBusy(true);
    setSyncError(null);
    try {
      // Called directly in click handler so Safari on iPhone/iPad allows the popup
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setSyncError('Google арқылы кіру сәтсіз болды. Қайталап көріңіз.');
      }
    } finally {
      setIsAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setIsAuthBusy(true);
    try {
      await signOut(auth);
    } finally {
      setIsAuthBusy(false);
    }
  }, []);

  return {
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
  };
}
