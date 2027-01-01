import { describe, expect, it } from 'vitest';
import { amc82027Pack } from '../../packs/amc8-2027';
import type { AttemptQuestion, ExamAttempt } from '../types/attempt';
import {
  extendUnfinishedBaselineIfNeeded,
  findMatchingUnfinishedDraft,
  pruneStaleDrafts,
} from './AttemptManager';
import { createTimer } from './ExamTimer';

function makeQuestions(count: number, answeredCount = 0): readonly AttemptQuestion[] {
  return Array.from({ length: count }, (_, i) => ({
    number: i + 1,
    selectedChoice: i < answeredCount ? 'A' : null,
    interactionState: i < answeredCount ? ('answered' as const) : ('unseen' as const),
    confidence: 'confident' as const,
  }));
}

function makeAttempt(overrides: Partial<ExamAttempt>): ExamAttempt {
  const count = overrides.questions?.length ?? overrides.questionNumbers?.length ?? 18;
  return {
    id: overrides.id ?? 'a1',
    packId: amc82027Pack.id,
    year: 2022,
    mode: 'baseline_sample',
    status: 'in_progress',
    title: '2022 Baseline Sample',
    questionNumbers: overrides.questionNumbers ?? Array.from({ length: count }, (_, i) => i + 1),
    isUntimed: true,
    timer: createTimer(0),
    questions: overrides.questions ?? makeQuestions(count, 0),
    createdAt: '2026-12-30T10:00:00.000Z',
    ...overrides,
  };
}

describe('AttemptManager', () => {
  it('prunes orphaned v1 drafts once the same test is completed, preserving completed attempts', () => {
    const ghost1 = makeAttempt({
      id: 'ghost-1',
      createdAt: '2026-12-30T08:00:00.000Z',
      questions: makeQuestions(18, 2),
    });
    const ghost2 = makeAttempt({
      id: 'ghost-2',
      createdAt: '2026-12-30T09:00:00.000Z',
      questions: makeQuestions(18, 5),
    });
    const completed = makeAttempt({
      id: 'done-18',
      status: 'completed',
      createdAt: '2026-12-30T09:30:00.000Z',
      completedAt: '2026-12-30T10:15:00.000Z',
      completedDate: '2026-12-30',
      score: 14,
      maxScore: 18,
      questions: makeQuestions(18, 18),
    });

    const result = pruneStaleDrafts([ghost1, ghost2, completed]);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('done-18');
    expect(result[0].score).toBe(14);
    expect(result[0].maxScore).toBe(18);
  });

  it('deduplicates multiple unfinished drafts for the same test, keeping the one with most answers', () => {
    const blank = makeAttempt({
      id: 'blank',
      year: 2024,
      mode: 'strict_mock',
      questionNumbers: Array.from({ length: 25 }, (_, i) => i + 1),
      questions: makeQuestions(25, 0),
      createdAt: '2026-12-31T10:00:00.000Z',
    });
    const withAnswers = makeAttempt({
      id: 'with-answers',
      year: 2024,
      mode: 'strict_mock',
      questionNumbers: Array.from({ length: 25 }, (_, i) => i + 1),
      questions: makeQuestions(25, 9),
      createdAt: '2026-12-31T09:00:00.000Z',
    });

    const result = pruneStaleDrafts([blank, withAnswers]);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('with-answers');
  });

  it('extends an unfinished 18-Q baseline draft to 25 Qs while keeping saved answers intact', () => {
    const draft18 = makeAttempt({
      id: 'draft-18',
      status: 'in_progress',
      questions: makeQuestions(18, 11),
      questionNumbers: Array.from({ length: 18 }, (_, i) => i + 1),
    });

    const upgraded = extendUnfinishedBaselineIfNeeded(draft18, amc82027Pack);
    expect(upgraded.questions).toHaveLength(25);
    expect(upgraded.questionNumbers[24]).toBe(25);
    expect(upgraded.questions[0].selectedChoice).toBe('A');
    expect(upgraded.questions[10].selectedChoice).toBe('A');
    expect(upgraded.questions[18].selectedChoice).toBeNull();
    expect(upgraded.title).toContain('Q1-Q25');

    // Never mutates completed 18-Q baselines.
    const completed18 = makeAttempt({
      id: 'done-18',
      status: 'completed',
      questions: makeQuestions(18, 18),
      questionNumbers: Array.from({ length: 18 }, (_, i) => i + 1),
      score: 14,
      maxScore: 18,
    });
    expect(extendUnfinishedBaselineIfNeeded(completed18, amc82027Pack)).toBe(completed18);
  });

  it('never hijacks launching another year or slice with an unrelated unfinished draft', () => {
    const unfinished2022 = makeAttempt({
      id: 'draft-2022',
      year: 2022,
      mode: 'baseline_sample',
      questions: makeQuestions(18, 5),
      questionNumbers: Array.from({ length: 18 }, (_, i) => i + 1),
    });

    // Launching 2024 Full Mock (25 Qs) must NOT match the 2022 draft.
    const match2024 = findMatchingUnfinishedDraft([unfinished2022], amc82027Pack.id, {
      year: 2024,
      mode: 'strict_mock',
      startQ: 1,
      endQ: 25,
      durationMinutes: 40,
      title: '2024 Full Timed Mock',
    });
    expect(match2024).toBeNull();

    // Launching Remaining Q19-Q25 must NOT match the Q1-Q18 draft.
    const matchRemaining = findMatchingUnfinishedDraft([unfinished2022], amc82027Pack.id, {
      year: 2022,
      mode: 'free_practice',
      startQ: 19,
      endQ: 25,
      title: '2022 Remaining Questions (Q19-Q25)',
    });
    expect(matchRemaining).toBeNull();

    // Launching the exact same 2022 baseline DOES resume it.
    const matchBaseline = findMatchingUnfinishedDraft([unfinished2022], amc82027Pack.id, {
      year: 2022,
      mode: 'baseline_sample',
      startQ: 1,
      endQ: 25,
      title: '2022 Baseline Sample (Q1-Q25)',
    });
    expect(matchBaseline?.id).toBe('draft-2022');
  });
});
