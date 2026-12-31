import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getPacingCue,
  getRemainingMs,
  pauseTimer,
  resumeTimer,
  syncTimer,
} from '../../domain/services/ExamTimer';
import type { ExamAttempt } from '../../domain/types/attempt';
import type { ChoiceLetter } from '../../domain/types/common';
import type { PacingCueRule } from '../../domain/types/pack';
import { useApp } from '../context/AppContext';
import { isEditableElement } from './useKeyboardGuard';

export type CockpitFilter = 'all' | 'unanswered' | 'flagged';

export function useExamCockpit(
  attempt: ExamAttempt,
  pacingCues: readonly PacingCueRule[],
  onAttemptChange: (next: ExamAttempt) => void,
) {
  const { container } = useApp();
  const [cursorIndex, setCursorIndex] = useState(0);
  const [filter, setFilter] = useState<CockpitFilter>('all');
  const [nowMs, setNowMs] = useState(() => container.clock.nowMs());

  const safeIndex = Math.min(cursorIndex, Math.max(0, attempt.questions.length - 1));
  const currentQuestion = attempt.questions[safeIndex];

  const saveAndEmit = useCallback(
    (next: ExamAttempt) => {
      onAttemptChange(next);
    },
    [onAttemptChange],
  );

  // Wall-clock tick: derives remaining time from timestamps, never decrements counters.
  useEffect(() => {
    if (attempt.isUntimed || attempt.status !== 'in_progress') {
      return;
    }
    const tick = () => {
      const current = container.clock.nowMs();
      setNowMs(current);
      if (attempt.timer.status === 'running') {
        const synced = syncTimer(attempt.timer, current);
        if (synced.status !== attempt.timer.status) {
          saveAndEmit({ ...attempt, timer: synced });
        }
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [attempt, container, saveAndEmit]);

  const remainingMs = useMemo(
    () => (attempt.isUntimed ? 0 : getRemainingMs(attempt.timer, nowMs)),
    [attempt.isUntimed, attempt.timer, nowMs],
  );

  const pacingCue = useMemo(
    () => (attempt.isUntimed ? null : getPacingCue(attempt.timer, nowMs, pacingCues)),
    [attempt.isUntimed, attempt.timer, nowMs, pacingCues],
  );

  const updateQuestion = useCallback(
    (
      index: number,
      updater: (q: ExamAttempt['questions'][number]) => ExamAttempt['questions'][number],
    ) => {
      const nextQuestions = attempt.questions.map((q, i) => (i === index ? updater(q) : q));
      saveAndEmit({ ...attempt, questions: nextQuestions });
    },
    [attempt, saveAndEmit],
  );

  const isTimerPaused = !attempt.isUntimed && attempt.timer.status === 'paused';

  const selectChoice = useCallback(
    (choice: ChoiceLetter) => {
      if (isTimerPaused) return;
      updateQuestion(safeIndex, (q) => ({
        ...q,
        selectedChoice: q.selectedChoice === choice ? null : choice,
        interactionState:
          q.interactionState === 'flagged'
            ? 'flagged'
            : q.selectedChoice === choice
              ? 'unseen'
              : 'answered',
      }));
    },
    [isTimerPaused, safeIndex, updateQuestion],
  );

  const toggleFlag = useCallback(() => {
    if (isTimerPaused) return;
    updateQuestion(safeIndex, (q) => {
      if (q.interactionState === 'flagged') {
        return {
          ...q,
          interactionState: q.selectedChoice ? 'reviewed' : 'unseen',
        };
      }
      return { ...q, interactionState: 'flagged' };
    });
  }, [isTimerPaused, safeIndex, updateQuestion]);

  const clearFlag = useCallback(
    (index: number) => {
      if (isTimerPaused) return;
      updateQuestion(index, (q) => ({
        ...q,
        interactionState: q.selectedChoice ? 'reviewed' : 'unseen',
      }));
    },
    [isTimerPaused, updateQuestion],
  );

  const toggleGuess = useCallback(() => {
    if (isTimerPaused) return;
    updateQuestion(safeIndex, (q) => ({
      ...q,
      confidence: q.confidence === 'guess' ? 'confident' : 'guess',
    }));
  }, [isTimerPaused, safeIndex, updateQuestion]);

  const togglePause = useCallback(() => {
    if (attempt.isUntimed) return;
    const current = container.clock.nowMs();
    setNowMs(current);
    if (attempt.timer.status === 'running') {
      saveAndEmit({ ...attempt, timer: pauseTimer(attempt.timer, current) });
    } else if (attempt.timer.status === 'paused') {
      saveAndEmit({ ...attempt, timer: resumeTimer(attempt.timer, current) });
    }
  }, [attempt, container, saveAndEmit]);

  const jumpNextUnanswered = useCallback(() => {
    const len = attempt.questions.length;
    for (let offset = 1; offset <= len; offset += 1) {
      const idx = (safeIndex + offset) % len;
      if (attempt.questions[idx].selectedChoice === null) {
        setCursorIndex(idx);
        return;
      }
    }
  }, [attempt.questions, safeIndex]);

  const jumpNextFlagged = useCallback(() => {
    const len = attempt.questions.length;
    for (let offset = 1; offset <= len; offset += 1) {
      const idx = (safeIndex + offset) % len;
      if (attempt.questions[idx].interactionState === 'flagged') {
        setCursorIndex(idx);
        return;
      }
    }
  }, [attempt.questions, safeIndex]);

  const movePrev = useCallback(() => {
    setCursorIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const moveNext = useCallback(() => {
    setCursorIndex((prev) => Math.min(attempt.questions.length - 1, prev + 1));
  }, [attempt.questions.length]);

  const moveToGrading = useCallback(() => {
    const current = container.clock.nowMs();
    const pausedOrExpired = attempt.isUntimed
      ? attempt.timer
      : syncTimer(attempt.timer, current);
    const finalizedTimer =
      !attempt.isUntimed && pausedOrExpired.status === 'running'
        ? pauseTimer(pausedOrExpired, current)
        : pausedOrExpired;
    // Automatically mark unanswered questions as blank so only answered ones need grading.
    const nextQuestions = attempt.questions.map((q) =>
      q.selectedChoice === null && q.outcome === undefined
        ? { ...q, outcome: 'blank' as const }
        : q,
    );
    saveAndEmit({
      ...attempt,
      status: 'grading',
      timer: finalizedTimer,
      questions: nextQuestions,
    });
  }, [attempt, container, saveAndEmit]);

  // Guarded keyboard shortcuts (inactive inside inputs, textareas, selects, contentEditable).
  useEffect(() => {
    if (attempt.status !== 'in_progress') {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableElement(event.target)) return;

      const key = event.key;
      const upper = key.toUpperCase();
      if (key === ' ') {
        if (!attempt.isUntimed) {
          event.preventDefault();
          togglePause();
        }
        return;
      }
      // Keep answers and navigation locked while a timed test is paused.
      if (isTimerPaused) {
        return;
      }
      if (upper === 'A' || upper === 'B' || upper === 'C' || upper === 'D' || upper === 'E') {
        event.preventDefault();
        selectChoice(upper as ChoiceLetter);
      } else if (upper === 'F') {
        event.preventDefault();
        toggleFlag();
      } else if (upper === 'G') {
        event.preventDefault();
        toggleGuess();
      } else if (key === 'ArrowLeft') {
        event.preventDefault();
        movePrev();
      } else if (key === 'ArrowRight') {
        event.preventDefault();
        moveNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    attempt.isUntimed,
    attempt.status,
    isTimerPaused,
    moveNext,
    movePrev,
    selectChoice,
    toggleFlag,
    toggleGuess,
    togglePause,
  ]);

  const answeredCount = attempt.questions.filter((q) => q.selectedChoice !== null).length;
  const flaggedCount = attempt.questions.filter((q) => q.interactionState === 'flagged').length;
  const guessCount = attempt.questions.filter((q) => q.confidence === 'guess').length;
  const unansweredCount = attempt.questions.length - answeredCount;

  return {
    cursorIndex: safeIndex,
    setCursorIndex,
    currentQuestion,
    filter,
    setFilter,
    remainingMs,
    pacingCue,
    answeredCount,
    unansweredCount,
    flaggedCount,
    guessCount,
    selectChoice,
    toggleFlag,
    clearFlag,
    toggleGuess,
    togglePause,
    jumpNextUnanswered,
    jumpNextFlagged,
    movePrev,
    moveNext,
    moveToGrading,
  };
}
