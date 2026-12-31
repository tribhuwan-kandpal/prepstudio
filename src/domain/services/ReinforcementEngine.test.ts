import { describe, expect, it } from 'vitest';
import { amc82027Pack } from '../../packs/amc8-2027';
import type { ProgressData } from '../types/progress';
import { createTimer } from './ExamTimer';
import {
  buildParentSummary,
  computeMilestones,
  computeWeeklyRhythm,
} from './ReinforcementEngine';

describe('ReinforcementEngine', () => {
  it('computes 5 of 7 weekly rhythm without punitive zero-streak framing', () => {
    const rhythm = computeWeeklyRhythm({
      activityLog: [
        { id: '1', date: '2027-01-10', kind: 'mistake_logged' },
        { id: '2', date: '2027-01-10', kind: 'vault_resolve' }, // same day deduplicated
        { id: '3', date: '2027-01-11', kind: 'attempt_completed' },
        { id: '4', date: '2027-01-12', kind: 'vault_resolve' },
        { id: '5', date: '2027-01-14', kind: 'mistake_logged' },
        { id: '6', date: '2027-01-15', kind: 'vault_resolve' },
      ],
      today: '2027-01-15',
      restDays: [0],
    });

    expect(rhythm.activeDays).toBe(5);
    expect(rhythm.targetDays).toBe(5);
    expect(rhythm.metTarget).toBe(true);
    expect(rhythm.days).toHaveLength(7);
  });

  it('derives milestones and factual Parent View conversation starters from real data', () => {
    const progress: ProgressData = {
      attempts: [
        {
          id: 'm1',
          packId: amc82027Pack.id,
          year: 2024,
          mode: 'strict_mock',
          status: 'completed',
          title: '2024 Full Timed Mock',
          questionNumbers: [1],
          isUntimed: false,
          timer: createTimer(2400000),
          questions: [],
          createdAt: '2027-01-10T00:00:00Z',
          completedDate: '2027-01-10',
          score: 16,
          maxScore: 25,
          zeroBlanks: true,
          usedTwoPassFlagging: true,
        },
      ],
      vault: [
        {
          key: 'amc8-2027:2024:8',
          packId: amc82027Pack.id,
          year: 2024,
          problemNumber: 8,
          domainId: 'geometry',
          rootCause: 'concept_gap',
          trickNote: 'Spot the 5-12-13 triangle.',
          wasLuckyGuess: false,
          status: 'conquered',
          firstLoggedAt: '2027-01-01',
          lastAttemptAt: '2027-01-09',
          conqueredAt: '2027-01-09',
          nextDueDate: null,
          taperDeferred: false,
          attemptHistory: [],
        },
      ],
      mistakes: [],
      activityLog: [{ id: 'a1', date: '2027-01-10', kind: 'attempt_completed' }],
    };

    const milestones = computeMilestones(progress, amc82027Pack);
    expect(milestones.find((m) => m.id === 'zero-blanks')?.achieved).toBe(true);
    expect(milestones.find((m) => m.id === 'two-pass-flagging')?.achieved).toBe(true);
    expect(milestones.find((m) => m.id === 'first-vault-conquered')?.achieved).toBe(true);
    expect(milestones.find((m) => m.id === 'benchmark-achievement-roll')?.achieved).toBe(true);
    expect(milestones.find((m) => m.id === 'benchmark-stretch-goal')?.achieved).toBe(false);

    const parent = buildParentSummary({
      progress,
      pack: amc82027Pack,
      today: '2027-01-10',
      restDays: [0],
    });
    expect(parent.conqueredCount).toBe(1);
    expect(parent.conversationStarters).toHaveLength(2);
    expect(parent.conversationStarters[0]).toContain('Geometry');
    expect(parent.conversationStarters[1]).toContain('16/25');
  });
});
