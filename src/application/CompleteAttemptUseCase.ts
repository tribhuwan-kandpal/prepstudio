import type { IClock } from '../domain/ports/IClock';
import type { IIdGenerator } from '../domain/ports/IIdGenerator';
import type { IProgressRepository } from '../domain/ports/IProgressRepository';
import { pruneStaleDrafts } from '../domain/services/AttemptManager';
import { completeTimer } from '../domain/services/ExamTimer';
import type { ExamAttempt } from '../domain/types/attempt';

export interface CompleteAttemptResult {
  readonly attempt: ExamAttempt;
}

export class CompleteAttemptUseCase {
  constructor(
    private readonly progressRepo: IProgressRepository,
    private readonly clock: IClock,
    private readonly idGenerator: IIdGenerator,
  ) {}

  /**
   * Persists an in-progress or grading attempt snapshot (for reload safety).
   * Once an attempt is completed, its answers and score are locked and cannot be overwritten.
   */
  saveDraft(attempt: ExamAttempt): ExamAttempt {
    const progress = this.progressRepo.load();
    const existingIdx = progress.attempts.findIndex((a) => a.id === attempt.id);
    if (existingIdx !== -1 && progress.attempts[existingIdx].status === 'completed') {
      return progress.attempts[existingIdx];
    }
    const nextAttempts =
      existingIdx === -1
        ? [attempt, ...progress.attempts]
        : progress.attempts.map((a, i) => (i === existingIdx ? attempt : a));
    this.progressRepo.save({
      ...progress,
      attempts: nextAttempts,
    });
    return attempt;
  }

  /** Discards an unfinished draft attempt. Completed attempts can never be discarded. */
  discardDraft(attemptId: string): boolean {
    const progress = this.progressRepo.load();
    const target = progress.attempts.find((a) => a.id === attemptId);
    if (!target || target.status === 'completed') {
      return false;
    }
    this.progressRepo.save({
      ...progress,
      attempts: progress.attempts.filter((a) => a.id !== attemptId),
    });
    return true;
  }

  /** Marks an attempt completed, computing score (correct + guess counts as +1). */
  execute(attempt: ExamAttempt): CompleteAttemptResult {
    const progress = this.progressRepo.load();
    const nowIso = this.clock.nowIso();
    const todayIso = this.clock.todayIso();
    const nowMs = this.clock.nowMs();

    const gradedQuestions = attempt.questions.map((q) => {
      if (q.outcome) {
        return q;
      }
      return {
        ...q,
        outcome: q.selectedChoice === null ? ('blank' as const) : ('incorrect' as const),
      };
    });

    const score = gradedQuestions.filter((q) => q.outcome === 'correct').length;
    const zeroBlanks =
      attempt.questions.length > 0 &&
      attempt.questions.every((q) => q.selectedChoice !== null);
    const usedTwoPassFlagging = attempt.questions.some(
      (q) => q.interactionState === 'flagged' || q.interactionState === 'reviewed',
    );

    const completed: ExamAttempt = {
      ...attempt,
      status: 'completed',
      timer: attempt.isUntimed ? attempt.timer : completeTimer(attempt.timer, nowMs),
      questions: gradedQuestions,
      completedAt: nowIso,
      completedDate: todayIso,
      score,
      maxScore: gradedQuestions.length,
      zeroBlanks,
      usedTwoPassFlagging,
    };

    const existingIdx = progress.attempts.findIndex((a) => a.id === completed.id);
    const rawNextAttempts =
      existingIdx === -1
        ? [completed, ...progress.attempts]
        : progress.attempts.map((a, i) => (i === existingIdx ? completed : a));
    const nextAttempts = pruneStaleDrafts(rawNextAttempts);

    this.progressRepo.save({
      ...progress,
      attempts: nextAttempts,
      activityLog: [
        ...progress.activityLog,
        {
          id: this.idGenerator.nextId(),
          date: todayIso,
          kind: 'attempt_completed',
          refId: completed.id,
        },
      ],
    });

    return { attempt: completed };
  }
}
