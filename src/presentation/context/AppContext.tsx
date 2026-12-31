import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { createAppContainer, type AppContainer } from '../../app/container';
import type { TodayViewModel } from '../../application/GetTodayViewUseCase';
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
  readonly activeAttempt: ExamAttempt | null;
  readonly saveActiveAttempt: (attempt: ExamAttempt) => void;
  readonly pauseAndExitAttempt: () => void;
  readonly discardActiveAttempt: () => void;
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
  const [activeAttempt, setActiveAttempt] = useState<ExamAttempt | null>(
    () => view.activeAttempt,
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
    setActiveAttempt(nextView.activeAttempt);
  }, [container, overrideRestDay]);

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

  const saveActiveAttempt = useCallback(
    (next: ExamAttempt) => {
      const saved = container.completeAttempt.saveDraft(next);
      setActiveAttempt(saved.status === 'completed' ? null : saved);
      setView(container.getTodayView.execute(overrideRestDay));
    },
    [container, overrideRestDay],
  );

  const pauseAndExitAttempt = useCallback(() => {
    if (activeAttempt && !activeAttempt.isUntimed && activeAttempt.status === 'in_progress') {
      const paused = pauseTimer(activeAttempt.timer, container.clock.nowMs());
      if (paused.status !== activeAttempt.timer.status) {
        const next: ExamAttempt = { ...activeAttempt, timer: paused };
        container.completeAttempt.saveDraft(next);
        setActiveAttempt(next);
      }
    }
    setView(container.getTodayView.execute(overrideRestDay));
    setActiveTab('today');
  }, [activeAttempt, container, overrideRestDay]);

  const discardActiveAttempt = useCallback(() => {
    if (!activeAttempt) {
      return;
    }
    container.completeAttempt.discardDraft(activeAttempt.id);
    const nextView = container.getTodayView.execute(overrideRestDay);
    setView(nextView);
    setActiveAttempt(nextView.activeAttempt);
  }, [activeAttempt, container, overrideRestDay]);

  const launchExam = useCallback(
    (target: MissionLaunchTarget) => {
      // Never wipe or hide an unfinished attempt when clicking a start button again.
      const existingProgress = container.progressRepo.load();
      const matchingDraft = existingProgress.attempts.find(
        (a) =>
          a.packId === view.pack.id &&
          a.status !== 'completed' &&
          a.year === target.year &&
          a.mode === target.mode,
      );
      const anyUnfinished = existingProgress.attempts.find(
        (a) => a.packId === view.pack.id && a.status !== 'completed',
      );
      const toResume = matchingDraft ?? anyUnfinished;
      if (toResume) {
        setActiveAttempt(toResume);
        setView(container.getTodayView.execute(overrideRestDay));
        setActiveTab('cockpit');
        return;
      }

      const questionNumbers = buildQuestionNumbers(target);
      const isUntimed =
        target.mode === 'baseline_sample' ||
        target.mode === 'taper_warmup' ||
        target.mode === 'free_practice';
      const durationMinutes =
        target.durationMinutes ?? view.pack.defaultDurationMinutes;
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
        packId: view.pack.id,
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
      setActiveAttempt(attempt);
      setView(container.getTodayView.execute(overrideRestDay));
      setActiveTab('cockpit');
    },
    [container, overrideRestDay, view.pack.defaultDurationMinutes, view.pack.id],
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
    activeAttempt,
    saveActiveAttempt,
    pauseAndExitAttempt,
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
