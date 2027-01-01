import type { AttemptQuestion, ExamAttempt } from '../types/attempt';
import type { MissionLaunchTarget } from '../types/mission';
import type { IExamPack } from '../types/pack';

function countAnswered(attempt: ExamAttempt): number {
  return attempt.questions.filter((q) => q.selectedChoice !== null).length;
}

function attemptKey(attempt: ExamAttempt): string {
  return `${attempt.packId}::${attempt.year}::${attempt.mode}`;
}

function rangeSignature(questionNumbers: readonly number[]): string {
  if (questionNumbers.length === 0) return '';
  return `${questionNumbers[0]}-${questionNumbers[questionNumbers.length - 1]}:${questionNumbers.length}`;
}

function isBetterDraft(candidate: ExamAttempt, current: ExamAttempt): boolean {
  const cAns = countAnswered(candidate);
  const curAns = countAnswered(current);
  if (cAns !== curAns) {
    return cAns > curAns;
  }
  return candidate.createdAt.localeCompare(current.createdAt) > 0;
}

/**
 * Removes orphaned/duplicate unfinished drafts left behind by older sessions.
 * Completed attempts are NEVER modified or removed.
 */
export function pruneStaleDrafts(
  attempts: readonly ExamAttempt[],
): readonly ExamAttempt[] {
  const completedByKey = new Map<string, ExamAttempt[]>();
  for (const a of attempts) {
    if (a.status !== 'completed') continue;
    const key = attemptKey(a);
    const list = completedByKey.get(key) ?? [];
    list.push(a);
    completedByKey.set(key, list);
  }

  const bestDraftBySig = new Map<string, ExamAttempt>();
  const kept: ExamAttempt[] = [];

  for (const a of attempts) {
    if (a.status === 'completed') {
      kept.push(a);
      continue;
    }

    const sameCompleted = completedByKey.get(attemptKey(a)) ?? [];
    const supersededByCompleted = sameCompleted.some((done) => {
      const doneTime = done.completedAt ?? done.createdAt;
      return done.createdAt >= a.createdAt || doneTime >= a.createdAt;
    });
    if (supersededByCompleted) {
      continue;
    }

    const sig = `${attemptKey(a)}::${rangeSignature(a.questionNumbers)}`;
    const existing = bestDraftBySig.get(sig);
    if (!existing || isBetterDraft(a, existing)) {
      bestDraftBySig.set(sig, a);
    }
  }

  const winningDraftIds = new Set(Array.from(bestDraftBySig.values()).map((d) => d.id));
  return attempts.filter((a) => a.status === 'completed' || winningDraftIds.has(a.id));
}

/**
 * Upgrades an in-progress 18-question baseline draft (from v1) to all 25 questions
 * while keeping every saved answer, flag, and guess intact.
 * Never touches completed or grading attempts.
 */
export function extendUnfinishedBaselineIfNeeded(
  attempt: ExamAttempt,
  pack: IExamPack,
): ExamAttempt {
  if (
    attempt.status !== 'in_progress' ||
    attempt.packId !== pack.id ||
    attempt.mode !== 'baseline_sample' ||
    attempt.year !== pack.schedule.baselineYear ||
    pack.schedule.baselineStartQ !== 1 ||
    pack.schedule.baselineEndQ !== 25 ||
    attempt.questionNumbers[0] !== 1 ||
    attempt.questions.length !== 18
  ) {
    return attempt;
  }

  const existingByNum = new Map<number, AttemptQuestion>(
    attempt.questions.map((q) => [q.number, q]),
  );
  const fullNumbers: number[] = [];
  const fullQuestions: AttemptQuestion[] = [];
  for (let n = 1; n <= 25; n += 1) {
    fullNumbers.push(n);
    fullQuestions.push(
      existingByNum.get(n) ?? {
        number: n,
        selectedChoice: null,
        interactionState: 'unseen',
        confidence: 'confident',
      },
    );
  }

  return {
    ...attempt,
    title: `${attempt.year} Baseline Sample (Q1-Q25)`,
    questionNumbers: fullNumbers,
    questions: fullQuestions,
  };
}

/**
 * Finds an unfinished draft matching the EXACT requested test (pack, year, mode, and range).
 * Never hijacks a click with an unrelated draft from another year or question slice.
 */
export function findMatchingUnfinishedDraft(
  attempts: readonly ExamAttempt[],
  packId: string,
  target: MissionLaunchTarget,
): ExamAttempt | null {
  const expectedCount =
    typeof target.count === 'number' && target.count > 0
      ? Math.min(target.count, target.endQ - target.startQ + 1)
      : target.endQ - target.startQ + 1;
  const expectedEndQ = target.startQ + expectedCount - 1;

  for (const a of attempts) {
    if (a.status === 'completed') continue;
    if (a.packId !== packId) continue;
    if (a.year !== target.year || a.mode !== target.mode) continue;
    if (a.questionNumbers.length === 0) continue;

    const firstQ = a.questionNumbers[0];
    const lastQ = a.questionNumbers[a.questionNumbers.length - 1];
    if (firstQ === target.startQ && lastQ === expectedEndQ) {
      return a;
    }
    // Also match an older 18-Q baseline draft if requesting full 1-25 baseline.
    if (
      target.mode === 'baseline_sample' &&
      target.startQ === 1 &&
      expectedEndQ === 25 &&
      firstQ === 1 &&
      lastQ === 18
    ) {
      return a;
    }
  }
  return null;
}

export function getUnfinishedDrafts(
  attempts: readonly ExamAttempt[],
  packId: string,
): readonly ExamAttempt[] {
  return attempts
    .filter((a) => a.packId === packId && a.status !== 'completed')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
