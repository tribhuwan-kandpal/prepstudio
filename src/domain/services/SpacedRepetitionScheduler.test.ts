import { describe, expect, it } from 'vitest';
import type { IIdGenerator } from '../ports/IIdGenerator';
import {
  getDueVaultItems,
  getPlaybookItems,
  makeVaultKey,
  recordColdAttempt,
  upsertVaultItem,
} from './SpacedRepetitionScheduler';

function makeIdGen(): IIdGenerator {
  let n = 0;
  return {
    nextId: () => {
      n += 1;
      return `id-${n}`;
    },
  };
}

describe('SpacedRepetitionScheduler', () => {
  const examDate = '2027-01-22';

  it('deduplicates entries by (packId, year, problemNumber) and appends attemptHistory', () => {
    const idGen = makeIdGen();
    const first = upsertVaultItem({
      items: [],
      input: {
        packId: 'amc8-2027',
        year: 2024,
        problemNumber: 12,
        domainId: 'geometry',
        rootCause: 'concept_gap',
        trickNote: 'Use complementary area.',
        wasLuckyGuess: false,
      },
      today: '2027-01-01',
      examDate,
      idGenerator: idGen,
    });

    expect(first).toHaveLength(1);
    expect(first[0].status).toBe('active');
    expect(first[0].nextDueDate).toBe('2027-01-04');

    const second = upsertVaultItem({
      items: first,
      input: {
        packId: 'amc8-2027',
        year: 2024,
        problemNumber: 12,
        domainId: 'geometry',
        rootCause: 'misread_question',
        trickNote: '',
        wasLuckyGuess: true,
      },
      today: '2027-01-05',
      examDate,
      idGenerator: idGen,
    });

    expect(second).toHaveLength(1);
    expect(second[0].attemptHistory).toHaveLength(2);
    expect(second[0].trickNote).toBe('Use complementary area.');
    expect(second[0].wasLuckyGuess).toBe(true);
    expect(second[0].nextDueDate).toBe('2027-01-08');
  });

  it('progresses Active -> Re-Solved Once (+4d) -> Conquered', () => {
    const idGen = makeIdGen();
    const key = makeVaultKey('amc8-2027', 2025, 7);
    let items = upsertVaultItem({
      items: [],
      input: {
        packId: 'amc8-2027',
        year: 2025,
        problemNumber: 7,
        domainId: 'number-theory',
        rootCause: 'concept_gap',
        trickNote: 'Prime factorize first.',
        wasLuckyGuess: false,
      },
      today: '2027-01-01',
      examDate,
      idGenerator: idGen,
    });

    expect(getDueVaultItems(items, '2027-01-03', examDate)).toHaveLength(0);
    expect(getDueVaultItems(items, '2027-01-04', examDate)).toHaveLength(1);

    items = recordColdAttempt({
      items,
      key,
      solvedCold: true,
      usedHint: false,
      today: '2027-01-04',
      examDate,
      idGenerator: idGen,
    });
    expect(items[0].status).toBe('resolved_once');
    expect(items[0].firstColdSolveAt).toBe('2027-01-04');
    expect(items[0].nextDueDate).toBe('2027-01-08');

    expect(getDueVaultItems(items, '2027-01-07', examDate)).toHaveLength(0);
    expect(getDueVaultItems(items, '2027-01-08', examDate)).toHaveLength(1);

    items = recordColdAttempt({
      items,
      key,
      solvedCold: true,
      usedHint: false,
      today: '2027-01-08',
      examDate,
      idGenerator: idGen,
    });
    expect(items[0].status).toBe('conquered');
    expect(items[0].nextDueDate).toBeNull();
    expect(getDueVaultItems(items, '2027-01-12', examDate)).toHaveLength(0);
  });

  it('resets Re-Solved Once back to Active (+3d) on failed re-solve', () => {
    const idGen = makeIdGen();
    const key = makeVaultKey('amc8-2027', 2024, 9);
    let items = upsertVaultItem({
      items: [],
      input: {
        packId: 'amc8-2027',
        year: 2024,
        problemNumber: 9,
        domainId: 'algebra',
        rootCause: 'concept_gap',
        trickNote: 'Isolate the sum.',
        wasLuckyGuess: false,
      },
      today: '2027-01-01',
      examDate,
      idGenerator: idGen,
    });

    items = recordColdAttempt({
      items,
      key,
      solvedCold: true,
      usedHint: false,
      today: '2027-01-04',
      examDate,
      idGenerator: idGen,
    });
    expect(items[0].status).toBe('resolved_once');

    items = recordColdAttempt({
      items,
      key,
      solvedCold: false,
      usedHint: true,
      today: '2027-01-08',
      examDate,
      idGenerator: idGen,
    });
    expect(items[0].status).toBe('active');
    expect(items[0].firstColdSolveAt).toBeUndefined();
    expect(items[0].nextDueDate).toBe('2027-01-11');
  });

  it('clamps cold re-solves inside final 48-hour taper and moves items to Playbook', () => {
    const idGen = makeIdGen();
    const items = upsertVaultItem({
      items: [],
      input: {
        packId: 'amc8-2027',
        year: 2025,
        problemNumber: 15,
        domainId: 'counting-prob',
        rootCause: 'concept_gap',
        trickNote: 'Count total minus bad cases.',
        wasLuckyGuess: false,
      },
      today: '2027-01-18', // +3d = 2027-01-21 (1 day before exam -> inside final 48h taper)
      examDate,
      idGenerator: idGen,
    });

    expect(items[0].taperDeferred).toBe(true);
    expect(items[0].nextDueDate).toBeNull();
    expect(getDueVaultItems(items, '2027-01-21', examDate)).toHaveLength(0);
    expect(getPlaybookItems(items)).toHaveLength(1);
  });

  it('suppresses due cold re-solves on taper days even for previously scheduled items', () => {
    const idGen = makeIdGen();
    const items = upsertVaultItem({
      items: [],
      input: {
        packId: 'amc8-2027',
        year: 2024,
        problemNumber: 3,
        domainId: 'arithmetic',
        rootCause: 'careless_arithmetic',
        trickNote: '',
        wasLuckyGuess: false,
      },
      today: '2027-01-10', // +3d = 2027-01-13
      examDate,
      idGenerator: idGen,
    });

    expect(getDueVaultItems(items, '2027-01-13', examDate)).toHaveLength(1);
    expect(getDueVaultItems(items, '2027-01-20', examDate)).toHaveLength(0);
    expect(getDueVaultItems(items, '2027-01-22', examDate)).toHaveLength(0);
  });
});
