import { describe, expect, it } from 'vitest';
import { GetTodayViewUseCase } from '../application/GetTodayViewUseCase';
import { SaveSettingsUseCase } from '../application/SaveSettingsUseCase';
import type { IClock } from '../domain/ports/IClock';
import type { IProgressRepository } from '../domain/ports/IProgressRepository';
import type { ISettingsRepository } from '../domain/ports/ISettingsRepository';
import { findMatchingUnfinishedDraft } from '../domain/services/AttemptManager';
import { createTimer } from '../domain/services/ExamTimer';
import type { ProgressData } from '../domain/types/progress';
import type { UserSettings } from '../domain/types/settings';
import { PackRegistry } from '../infrastructure/PackRegistry';
import { amc82027Pack } from '../packs/amc8-2027';

describe('v1 localStorage migration & stale-draft safety', () => {
  it('cleans orphaned v1 18-Q drafts while preserving completed 18-Q baseline and Vault', () => {
    let progress: ProgressData = {
      attempts: [
        // Orphaned ghost drafts from v1 before submission
        {
          id: 'ghost-a',
          packId: amc82027Pack.id,
          year: 2022,
          mode: 'baseline_sample',
          status: 'in_progress',
          title: '2022 Baseline Sample (Q1–Q18)',
          questionNumbers: Array.from({ length: 18 }, (_, i) => i + 1),
          isUntimed: true,
          timer: createTimer(0),
          questions: Array.from({ length: 18 }, (_, i) => ({
            number: i + 1,
            selectedChoice: i < 4 ? ('B' as const) : null,
            interactionState: i < 4 ? ('answered' as const) : ('unseen' as const),
            confidence: 'confident' as const,
          })),
          createdAt: '2026-12-30T08:00:00.000Z',
        },
        // Already submitted and evaluated 18-Q baseline
        {
          id: 'submitted-18',
          packId: amc82027Pack.id,
          year: 2022,
          mode: 'baseline_sample',
          status: 'completed',
          title: '2022 Baseline Sample (Q1–Q18)',
          questionNumbers: Array.from({ length: 18 }, (_, i) => i + 1),
          isUntimed: true,
          timer: createTimer(0),
          questions: Array.from({ length: 18 }, (_, i) => ({
            number: i + 1,
            selectedChoice: 'C' as const,
            interactionState: 'answered' as const,
            confidence: 'confident' as const,
            outcome: i < 14 ? ('correct' as const) : ('incorrect' as const),
          })),
          createdAt: '2026-12-30T09:00:00.000Z',
          completedAt: '2026-12-30T09:40:00.000Z',
          completedDate: '2026-12-30',
          score: 14,
          maxScore: 18,
        },
      ],
      vault: [
        {
          key: 'amc8-2027:2022:15',
          packId: amc82027Pack.id,
          year: 2022,
          problemNumber: 15,
          domainId: 'geometry',
          rootCause: 'concept_gap',
          trickNote: 'Area minus triangle.',
          wasLuckyGuess: false,
          status: 'active',
          firstLoggedAt: '2026-12-30',
          lastAttemptAt: '2026-12-30',
          nextDueDate: '2027-01-02',
          taperDeferred: false,
          attemptHistory: [{ id: 'h1', date: '2026-12-30', kind: 'logged' }],
        },
      ],
      mistakes: [],
      activityLog: [{ id: 'act1', date: '2026-12-30', kind: 'attempt_completed' }],
    };

    let settings: UserSettings | null = {
      activePackId: amc82027Pack.id,
      examDate: '2027-01-22',
      examDateConfirmed: true,
      restDays: [0],
      dailyMode: 'standard',
      theme: 'light',
      onboardingCompleted: true,
    };

    const progressRepo: IProgressRepository = {
      load: () => progress,
      save: (next) => {
        progress = next;
      },
      clear: () => {
        progress = { attempts: [], vault: [], mistakes: [], activityLog: [] };
      },
    };
    const settingsRepo: ISettingsRepository = {
      load: () => settings,
      save: (s) => {
        settings = s;
      },
    };
    const clock: IClock = {
      nowMs: () => Date.parse('2026-12-31T12:00:00.000Z'),
      todayIso: () => '2026-12-31',
      nowIso: () => '2026-12-31T12:00:00.000Z',
    };
    const registry = new PackRegistry();
    registry.register(amc82027Pack, true);

    const saveSettings = new SaveSettingsUseCase(settingsRepo, registry);
    const getToday = new GetTodayViewUseCase(saveSettings, progressRepo, registry, clock);

    const view = getToday.execute(false);

    // Orphaned v1 18-Q draft is removed automatically.
    expect(view.unfinishedDrafts).toHaveLength(0);
    expect(view.activeAttempt).toBeNull();

    // Submitted 14/18 baseline and Vault item remain 100% preserved.
    expect(progress.attempts).toHaveLength(1);
    expect(progress.attempts[0].id).toBe('submitted-18');
    expect(progress.attempts[0].score).toBe(14);
    expect(progress.attempts[0].maxScore).toBe(18);
    expect(progress.vault).toHaveLength(1);

    // Phase advances cleanly to Phase 2 (repair) with 25-Q 2024 mock.
    expect(view.missionPlan.phase).toBe('repair');
    const mock2024 = view.missionPlan.items.find((i) => i.kind === 'timed_mock');
    expect(mock2024?.launchTarget?.startQ).toBe(1);
    expect(mock2024?.launchTarget?.endQ).toBe(25);
    expect(
      findMatchingUnfinishedDraft(view.unfinishedDrafts, amc82027Pack.id, mock2024!.launchTarget!),
    ).toBeNull();
  });
});
