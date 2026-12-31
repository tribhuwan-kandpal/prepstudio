import { describe, expect, it } from 'vitest';
import { amc82027Pack } from '../../packs/amc8-2027';
import type { IClock } from '../ports/IClock';
import type { ProgressData } from '../types/progress';
import { createTimer } from './ExamTimer';
import { planToday } from './MissionPlanner';

function makeClock(today: string): IClock {
  return {
    todayIso: () => today,
    nowIso: () => `${today}T12:00:00.000Z`,
    nowMs: () => Date.parse(`${today}T12:00:00.000Z`),
  };
}

function emptyProgress(): ProgressData {
  return { attempts: [], vault: [], mistakes: [], activityLog: [] };
}

describe('MissionPlanner', () => {
  const examDate = '2027-01-22';

  it('caps daily missions at 3 and never stacks overdue Vault batches', () => {
    const clock = makeClock('2027-01-15'); // 7 days out (tight runway)
    const overdueVault = Array.from({ length: 8 }, (_, i) => ({
      key: `amc8-2027:2024:${i + 1}`,
      packId: amc82027Pack.id,
      year: 2024,
      problemNumber: i + 1,
      domainId: 'algebra',
      rootCause: 'concept_gap' as const,
      trickNote: 'Check sign.',
      wasLuckyGuess: false,
      status: 'active' as const,
      firstLoggedAt: '2027-01-01',
      lastAttemptAt: '2027-01-01',
      nextDueDate: '2027-01-04', // overdue
      taperDeferred: false,
      attemptHistory: [],
    }));

    const plan = planToday({
      today: clock.todayIso(),
      examDate,
      pack: amc82027Pack,
      progress: {
        ...emptyProgress(),
        vault: overdueVault,
      },
      mode: 'standard',
      restDays: [],
    });

    expect(plan.isTightRunway).toBe(true);
    expect(plan.items.length).toBeLessThanOrEqual(3);
    const vaultMissions = plan.items.filter((i) => i.kind === 'vault_resolve');
    expect(vaultMissions).toHaveLength(1);
    expect(vaultMissions[0].title).toContain('3 of 8 due');
  });

  it('consolidates tight runway (< 10 days) to 2025 + 2026 without cutting Vault review', () => {
    const clock = makeClock('2027-01-16'); // 6 days out
    const plan = planToday({
      today: clock.todayIso(),
      examDate,
      pack: amc82027Pack,
      progress: emptyProgress(),
      mode: 'standard',
      restDays: [],
    });

    expect(plan.isTightRunway).toBe(true);
    const mockMission = plan.items.find((i) => i.kind === 'timed_mock');
    expect(mockMission?.launchTarget?.year).toBe(2025);

    const after2025 = planToday({
      today: '2027-01-18', // 4 days out
      examDate,
      pack: amc82027Pack,
      progress: {
        ...emptyProgress(),
        attempts: [
          {
            id: 'a-2025',
            packId: amc82027Pack.id,
            year: 2025,
            mode: 'strict_mock',
            status: 'completed',
            title: '2025 Mock',
            questionNumbers: [1],
            isUntimed: false,
            timer: createTimer(2400000),
            questions: [],
            createdAt: '2027-01-16T00:00:00Z',
            completedDate: '2027-01-16',
            score: 14,
            maxScore: 25,
          },
        ],
      },
      mode: 'standard',
      restDays: [],
    });

    const mock2026 = after2025.items.find((i) => i.kind === 'timed_mock');
    expect(mock2026?.launchTarget?.year).toBe(2026);
  });

  it('omits 40-min full mocks in Focused Sprint mode', () => {
    const plan = planToday({
      today: '2027-01-16', // 6 days out
      examDate,
      pack: amc82027Pack,
      progress: emptyProgress(),
      mode: 'sprint',
      restDays: [],
    });

    expect(plan.items.some((i) => i.kind === 'timed_mock')).toBe(false);
  });

  it('switches to Playbook + optional Q1-Q8 warmup only in final 48-hour taper', () => {
    const plan = planToday({
      today: '2027-01-20', // 2 days out = 48h taper
      examDate,
      pack: amc82027Pack,
      progress: emptyProgress(),
      mode: 'standard',
      restDays: [],
    });

    expect(plan.isTaperWindow).toBe(true);
    expect(plan.items.some((i) => i.kind === 'timed_mock')).toBe(false);
    expect(plan.items.some((i) => i.kind === 'vault_resolve')).toBe(false);
    expect(plan.items.some((i) => i.kind === 'playbook_review')).toBe(true);
    expect(plan.items.some((i) => i.kind === 'taper_warmup')).toBe(true);
  });

  it('plans full 25 questions for standard baseline sample', () => {
    const plan = planToday({
      today: '2027-01-04', // Monday, > 10 days out
      examDate,
      pack: amc82027Pack,
      progress: emptyProgress(),
      mode: 'standard',
      restDays: [0],
    });

    const baseline = plan.items.find((i) => i.kind === 'baseline');
    expect(baseline?.launchTarget?.startQ).toBe(1);
    expect(baseline?.launchTarget?.endQ).toBe(25);
  });

  it('preserves Phase 1 completion for an already-submitted 18-question 2022 baseline', () => {
    const plan = planToday({
      today: '2027-01-04',
      examDate,
      pack: amc82027Pack,
      progress: {
        ...emptyProgress(),
        attempts: [
          {
            id: 'old-baseline-18',
            packId: amc82027Pack.id,
            year: 2022,
            mode: 'baseline_sample',
            status: 'completed',
            title: '2022 Baseline Sample (Q1-Q18)',
            questionNumbers: Array.from({ length: 18 }, (_, i) => i + 1),
            isUntimed: true,
            timer: createTimer(0),
            questions: [],
            createdAt: '2027-01-01T00:00:00Z',
            completedDate: '2027-01-01',
            score: 12,
            maxScore: 18,
          },
        ],
      },
      mode: 'standard',
      restDays: [0],
    });

    expect(plan.phase).toBe('repair');
  });

  it('respects weekly rest days when outside taper window', () => {
    // 2027-01-03 is a Sunday (dayOfWeek = 0)
    const plan = planToday({
      today: '2027-01-03',
      examDate,
      pack: amc82027Pack,
      progress: emptyProgress(),
      mode: 'standard',
      restDays: [0],
    });

    expect(plan.isRestDay).toBe(true);
    expect(plan.items).toHaveLength(1);
    expect(plan.totalEstimatedMinutes).toBe(0);
  });
});
