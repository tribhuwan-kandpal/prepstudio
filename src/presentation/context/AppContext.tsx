import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { createAppContainer, type AppContainer } from '../../app/container';
import type { TodayViewModel } from '../../application/GetTodayViewUseCase';
import { findMatchingUnfinishedDraft } from '../../domain/services/AttemptManager';
import { createTimer, pauseTimer, startTimer } from '../../domain/services/ExamTimer';
import type { AttemptQuestion, ExamAttempt } from '../../domain/types/attempt';
import type { MissionLaunchTarget } from '../../domain/types/mission';
import type { UserSettings } from '../../domain/types/settings';

export type AppTab = 'today' | 'cockpit' | 'vault' | 'progress' | 'settings';
export type VaultSubTab = 'due' | 'all' | 'playbook';

export interface MistakeModalTarget {
  readonly year: number;
  readonly problemNumber: number;
  readonly wasLuckyGuess: boolean;
  readonly attemptId?: string;
}

interface AppContextValue {
  readonly container: AppContainer;
  readonly view: TodayViewModel;
  readonly activeTab: AppTab;
  readonly vaultSubTab: VaultSubTab;
  readonly formulaCardOpen: boolean;
  readonly isStrictMockActive: boolean;
  readonly mistakeModalTarget: MistakeModalTarget | null;
  readonly setActiveTab: (tab: AppTab) => void;
  readonly openVaultTab: (subTab: VaultSubTab) => void;
  readonly setFormulaCardOpen: (open: boolean) => void;
  readonly openMistakeLogger: (target: MistakeModalTarget) => void;
  readonly closeMistakeLogger: () => void;
  readonly refresh: () => void;
  readonly updateSettings: (patch: Partial<UserSettings>) => void;
  readonly overrideRestDayForToday: () => void;
  readonly launchExam: (target: MissionLaunchTarget) => void;
  readonly openDraft: (attemptId: string) => void;
  readonly unfinishedDrafts: readonly ExamAttempt[];
  readonly activeAttempt: ExamAttempt | null;
  readonly saveActiveAttempt: (attempt: ExamAttempt) => void;
  readonly pauseAndExitAttempt: () => void;
  readonly discardDraftById: (attemptId: string) => void;
  readonly discardActiveAttempt: () => void;
}

const OPEN_ATTEMPT_SESSION_KEY = 'prepstudio:v1:openAttemptId';

function readOpenAttemptId(): string | null {
  try {
    return typeof sessionStorage !== 'undefined'
      ? sessionStorage.getItem(OPEN_ATTEMPT_SESSION_KEY)
      : null;
  } catch {
    return null;
  }
}

function writeOpenAttemptId(id: string | null): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    if (id === null) {
      sessionStorage.removeItem(OPEN_ATTEMPT_SESSION_KEY);
    } else {
      sessionStorage.setItem(OPEN_ATTEMPT_SESSION_KEY, id);
    }
  } catch {
    // ignore storage errors
  }
}

const AppContext = createContext<AppContextValue | null>(null);

function buildQuestionNumbers(target: MissionLaunchTarget): readonly number[] {
  const nums: number[] = [];
  for (let n = target.startQ; n <= target.endQ; n += 1) {
    nums.push(n);
  }
  if (typeof target.count === 'number' && target.count > 0 && target.count < nums.length) {
    return nums.slice(0, target.count);
  }
  return nums;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const container = useMemo(() => createAppContainer(), []);
  const [overrideRestDay, setOverrideRestDay] = useState(false);
  const [view, setView] = useState<TodayViewModel>(() => container.getTodayView.execute(false));
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [vaultSubTab, setVaultSubTab] = useState<VaultSubTab>('due');
  const [formulaCardOpen, setFormulaCardOpenState] = useState(false);
  const [mistakeModalTarget, setMistakeModalTarget] = useState<MistakeModalTarget | null>(null);
  const [openAttemptId, setOpenAttemptIdState] = useState<string | null>(() => {
    const saved = readOpenAttemptId();
    if (saved && view.unfinishedDrafts.some((d) => d.id === saved)) {
      return saved;
    }
    return null;
  });

  const setOpenAttemptId = useCallback((id: string | null) => {
    writeOpenAttemptId(id);
    setOpenAttemptIdState(id);
  }, []);

  const activeAttempt = useMemo(
    () =>
      openAttemptId
        ? view.unfinishedDrafts.find((a) => a.id === openAttemptId) ?? null
        : null,
    [openAttemptId, view.unfinishedDrafts],
  );

  const isStrictMockActive = Boolean(
    activeAttempt &&
      activeAttempt.status === 'in_progress' &&
      activeAttempt.mode === 'strict_mock',
  );

  useEffect(() => {
    const root = document.documentElement;
    if (view.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [view.settings.theme]);

  // Automatically close Formula Card if Strict Timed Mock starts.
  useEffect(() => {
    if (isStrictMockActive && formulaCardOpen) {
      setFormulaCardOpenState(false);
    }
  }, [isStrictMockActive, formulaCardOpen]);

  const refresh = useCallback(() => {
    const nextView = container.getTodayView.execute(overrideRestDay);
    setView(nextView);
    if (
      openAttemptId &&
      !nextView.unfinishedDrafts.some((d) => d.id === openAttemptId)
    ) {
      setOpenAttemptId(null);
    }
  }, [container, openAttemptId, overrideRestDay, setOpenAttemptId]);

  const updateSettings = useCallback(
    (patch: Partial<UserSettings>) => {
      container.saveSettings.execute(patch);
      const nextView = container.getTodayView.execute(overrideRestDay);
      setView(nextView);
    },
    [container, overrideRestDay],
  );

  const overrideRestDayForToday = useCallback(() => {
    setOverrideRestDay(true);
    setView(container.getTodayView.execute(true));
  }, [container]);

  const setFormulaCardOpen = useCallback(
    (open: boolean) => {
      if (open && isStrictMockActive) {
        return;
      }
      setFormulaCardOpenState(open);
    },
    [isStrictMockActive],
  );

  const openVaultTab = useCallback((subTab: VaultSubTab) => {
    setVaultSubTab(subTab);
    setActiveTab('vault');
  }, []);

  const openDraft = useCallback(
    (attemptId: string) => {
      const nextView = container.getTodayView.execute(overrideRestDay);
      setView(nextView);
      if (nextView.unfinishedDrafts.some((d) => d.id === attemptId)) {
        setOpenAttemptId(attemptId);
        setActiveTab('cockpit');
      }
    },
    [container, overrideRestDay, setOpenAttemptId],
  );

  const saveActiveAttempt = useCallback(
    (next: ExamAttempt) => {
      const saved = container.completeAttempt.saveDraft(next);
      const nextView = container.getTodayView.execute(overrideRestDay);
      setView(nextView);
      if (saved.status === 'completed') {
        setOpenAttemptId(null);
      } else {
        setOpenAttemptId(saved.id);
      }
    },
    [container, overrideRestDay, setOpenAttemptId],
  );

  const pauseAndExitAttempt = useCallback(() => {
    if (activeAttempt && !activeAttempt.isUntimed && activeAttempt.status === 'in_progress') {
      const paused = pauseTimer(activeAttempt.timer, container.clock.nowMs());
      if (paused.status !== activeAttempt.timer.status) {
        const next: ExamAttempt = { ...activeAttempt, timer: paused };
        container.completeAttempt.saveDraft(next);
      }
    }
    setOpenAttemptId(null);
    setView(container.getTodayView.execute(overrideRestDay));
    setActiveTab('today');
  }, [activeAttempt, container, overrideRestDay, setOpenAttemptId]);

  const discardDraftById = useCallback(
    (attemptId: string) => {
      container.completeAttempt.discardDraft(attemptId);
      if (openAttemptId === attemptId) {
        setOpenAttemptId(null);
      }
      setView(container.getTodayView.execute(overrideRestDay));
    },
    [container, openAttemptId, overrideRestDay, setOpenAttemptId],
  );

  const discardActiveAttempt = useCallback(() => {
    if (!activeAttempt) {
      return;
    }
    discardDraftById(activeAttempt.id);
  }, [activeAttempt, discardDraftById]);

  const launchExam = useCallback(
    (target: MissionLaunchTarget) => {
      // Refresh first so stale v1 drafts are pruned and unfinished 18-Q baselines are extended.
      const freshView = container.getTodayView.execute(overrideRestDay);
      const matchingDraft = findMatchingUnfinishedDraft(
        freshView.unfinishedDrafts,
        freshView.pack.id,
        target,
      );
      if (matchingDraft) {
        setView(freshView);
        setOpenAttemptId(matchingDraft.id);
        setActiveTab('cockpit');
        return;
      }

      const questionNumbers = buildQuestionNumbers(target);
      const isUntimed =
        target.mode === 'baseline_sample' ||
        target.mode === 'taper_warmup' ||
        target.mode === 'free_practice';
      const durationMinutes =
        target.durationMinutes ?? freshView.pack.defaultDurationMinutes;
      const baseTimer = createTimer(isUntimed ? 0 : durationMinutes * 60 * 1000);
      const timer = isUntimed ? baseTimer : startTimer(baseTimer, container.clock.nowMs());

      const questions: AttemptQuestion[] = questionNumbers.map((num) => ({
        number: num,
        selectedChoice: null,
        interactionState: 'unseen',
        confidence: 'confident',
      }));

      const attempt: ExamAttempt = {
        id: container.idGenerator.nextId(),
        packId: freshView.pack.id,
        year: target.year,
        mode: target.mode,
        status: 'in_progress',
        title: target.title,
        questionNumbers,
        isUntimed,
        timer,
        questions,
        createdAt: container.clock.nowIso(),
      };

      container.completeAttempt.saveDraft(attempt);
      const updatedView = container.getTodayView.execute(overrideRestDay);
      setView(updatedView);
      setOpenAttemptId(attempt.id);
      setActiveTab('cockpit');
    },
    [container, overrideRestDay, setOpenAttemptId],
  );

  const openMistakeLogger = useCallback((target: MistakeModalTarget) => {
    setMistakeModalTarget(target);
  }, []);

  const closeMistakeLogger = useCallback(() => {
    setMistakeModalTarget(null);
  }, []);

  const value: AppContextValue = {
    container,
    view,
    activeTab,
    vaultSubTab,
    formulaCardOpen,
    isStrictMockActive,
    mistakeModalTarget,
    setActiveTab,
    openVaultTab,
    setFormulaCardOpen,
    openMistakeLogger,
    closeMistakeLogger,
    refresh,
    updateSettings,
    overrideRestDayForToday,
    launchExam,
    openDraft,
    unfinishedDrafts: view.unfinishedDrafts,
    activeAttempt,
    saveActiveAttempt,
    pauseAndExitAttempt,
    discardDraftById,
    discardActiveAttempt,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider.');
  }
  return ctx;
}
