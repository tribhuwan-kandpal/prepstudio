import { describe, expect, it } from 'vitest';
import type { IClock } from '../domain/ports/IClock';
import type { IIdGenerator } from '../domain/ports/IIdGenerator';
import type { IProgressRepository } from '../domain/ports/IProgressRepository';
import { createTimer } from '../domain/services/ExamTimer';
import type { ExamAttempt } from '../domain/types/attempt';
import type { ProgressData } from '../domain/types/progress';
import { CompleteAttemptUseCase } from './CompleteAttemptUseCase';

function makeInMemoryRepo(): IProgressRepository {
  let state: ProgressData = { attempts: [], vault: [], mistakes: [], activityLog: [] };
  return {
    load: () => state,
    save: (next) => {
      state = next;
    },
    clear: () => {
      state = { attempts: [], vault: [], mistakes: [], activityLog: [] };
    },
  };
}

function makeClock(): IClock {
  return {
    nowMs: () => 1_000_000,
    todayIso: () => '2027-01-05',
    nowIso: () => '2027-01-05T12:00:00.000Z',
  };
}

function makeIdGen(): IIdGenerator {
  let n = 0;
  return {
    nextId: () => {
      n += 1;
      return `id-${n}`;
    },
  };
}

function makeSampleAttempt(id = 'attempt-1'): ExamAttempt {
  return {
    id,
    packId: 'amc8-2027',
    year: 2022,
    mode: 'baseline_sample',
    status: 'in_progress',
    title: '2022 Baseline Sample (Q1-Q2)',
    questionNumbers: [1, 2],
    isUntimed: true,
    timer: createTimer(0),
    questions: [
      { number: 1, selectedChoice: 'A', interactionState: 'answered', confidence: 'confident' },
      { number: 2, selectedChoice: null, interactionState: 'unseen', confidence: 'confident' },
    ],
    createdAt: '2027-01-05T10:00:00.000Z',
  };
}

describe('CompleteAttemptUseCase', () => {
  it('persists and updates drafts cleanly across reloads', () => {
    const repo = makeInMemoryRepo();
    const useCase = new CompleteAttemptUseCase(repo, makeClock(), makeIdGen());

    const draft = makeSampleAttempt();
    useCase.saveDraft(draft);
    expect(repo.load().attempts).toHaveLength(1);
    expect(repo.load().attempts[0].questions[0].selectedChoice).toBe('A');

    const updated: ExamAttempt = {
      ...draft,
      questions: [
        draft.questions[0],
        { number: 2, selectedChoice: 'C', interactionState: 'answered', confidence: 'guess' },
      ],
    };
    useCase.saveDraft(updated);
    expect(repo.load().attempts).toHaveLength(1);
    expect(repo.load().attempts[0].questions[1].selectedChoice).toBe('C');
    expect(repo.load().attempts[0].questions[1].confidence).toBe('guess');
  });

  it('locks completed attempts so saveDraft cannot overwrite answers or score', () => {
    const repo = makeInMemoryRepo();
    const useCase = new CompleteAttemptUseCase(repo, makeClock(), makeIdGen());

    const draft: ExamAttempt = {
      ...makeSampleAttempt(),
      questions: [
        {
          number: 1,
          selectedChoice: 'A',
          interactionState: 'answered',
          confidence: 'confident',
          outcome: 'correct',
        },
        {
          number: 2,
          selectedChoice: 'C',
          interactionState: 'answered',
          confidence: 'guess',
          outcome: 'correct',
        },
      ],
    };
    const { attempt: completed } = useCase.execute(draft);
    expect(completed.status).toBe('completed');
    expect(completed.score).toBe(2);

    const tamper: ExamAttempt = {
      ...completed,
      status: 'in_progress',
      score: 0,
      questions: draft.questions.map((q) => ({ ...q, selectedChoice: 'E', outcome: 'incorrect' })),
    };
    const returned = useCase.saveDraft(tamper);
    expect(returned.status).toBe('completed');
    expect(returned.score).toBe(2);
    expect(repo.load().attempts[0].status).toBe('completed');
    expect(repo.load().attempts[0].score).toBe(2);
    expect(repo.load().attempts[0].questions[0].selectedChoice).toBe('A');
  });

  it('discards unfinished drafts but refuses to delete completed attempts', () => {
    const repo = makeInMemoryRepo();
    const useCase = new CompleteAttemptUseCase(repo, makeClock(), makeIdGen());

    const draft = makeSampleAttempt('draft-1');
    useCase.saveDraft(draft);
    expect(useCase.discardDraft('draft-1')).toBe(true);
    expect(repo.load().attempts).toHaveLength(0);

    const finished = makeSampleAttempt('done-1');
    useCase.execute(finished);
    expect(useCase.discardDraft('done-1')).toBe(false);
    expect(repo.load().attempts).toHaveLength(1);
    expect(repo.load().attempts[0].id).toBe('done-1');
  });
});
