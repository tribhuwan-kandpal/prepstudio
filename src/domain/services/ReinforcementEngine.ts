import {
  DAY_OF_WEEK_LABELS,
  WEEKLY_RHYTHM_TARGET_DAYS,
  WEEKLY_RHYTHM_WINDOW_DAYS,
} from '../constants/rules';
import type { DayOfWeek, IsoDateString } from '../types/common';
import type { IExamPack } from '../types/pack';
import type {
  ConqueredWeakSpot,
  ParentSummary,
  ProcessMilestone,
  ProgressData,
  RhythmDay,
  WeeklyRhythm,
} from '../types/progress';
import type { ActivityLogEntry } from '../types/settings';
import { addDays, getDayOfWeek } from '../utils/dateUtils';

export interface ComputeWeeklyRhythmParams {
  readonly activityLog: readonly ActivityLogEntry[];
  readonly today: IsoDateString;
  readonly restDays: readonly DayOfWeek[];
}

export function computeWeeklyRhythm(
  params: ComputeWeeklyRhythmParams,
): WeeklyRhythm {
  const { activityLog, today, restDays } = params;
  const activeDates = new Set(activityLog.map((e) => e.date));
  const days: RhythmDay[] = [];
  let activeDays = 0;

  for (let offset = WEEKLY_RHYTHM_WINDOW_DAYS - 1; offset >= 0; offset -= 1) {
    const date = addDays(today, -offset);
    const dow = getDayOfWeek(date);
    const active = activeDates.has(date);
    if (active) {
      activeDays += 1;
    }
    days.push({
      date,
      label: DAY_OF_WEEK_LABELS[dow],
      active,
      isRestDay: restDays.includes(dow),
      isToday: offset === 0,
    });
  }

  return {
    windowDays: WEEKLY_RHYTHM_WINDOW_DAYS,
    activeDays,
    targetDays: WEEKLY_RHYTHM_TARGET_DAYS,
    metTarget: activeDays >= WEEKLY_RHYTHM_TARGET_DAYS,
    days,
  };
}

export function computeMilestones(
  progress: ProgressData,
  pack: IExamPack,
): readonly ProcessMilestone[] {
  const completedAttempts = progress.attempts.filter(
    (a) => a.packId === pack.id && a.status === 'completed',
  );
  const fullMocks = completedAttempts.filter((a) => a.mode === 'strict_mock');
  const zeroBlankMock = fullMocks.find((a) => a.zeroBlanks === true);
  const usedFlaggingAttempt = completedAttempts.find(
    (a) => a.usedTwoPassFlagging === true,
  );
  const conqueredItems = progress.vault.filter(
    (v) => v.packId === pack.id && v.status === 'conquered',
  );
  const tricksLogged = progress.vault.filter(
    (v) => v.packId === pack.id && v.trickNote.trim().length > 0,
  ).length;

  const milestones: ProcessMilestone[] = [
    {
      id: 'first-baseline',
      title: 'Completed a Baseline Sample',
      description: 'Finished the untimed baseline set to see your starting level.',
      achieved: completedAttempts.some((a) => a.mode === 'baseline_sample'),
    },
    {
      id: 'zero-blanks',
      title: 'Zero Blanks on a Mock',
      description: 'Answered every question on a full timed mock (no guessing penalty).',
      achieved: Boolean(zeroBlankMock),
      evidence: zeroBlankMock ? zeroBlankMock.title : undefined,
    },
    {
      id: 'two-pass-flagging',
      title: 'Used Two-Pass Flagging',
      description: 'Flagged a problem for Pass 2 instead of getting stuck.',
      achieved: Boolean(usedFlaggingAttempt),
      evidence: usedFlaggingAttempt ? usedFlaggingAttempt.title : undefined,
    },
    {
      id: 'first-vault-conquered',
      title: 'First Vault Problem Conquered',
      description: 'Solved a missed problem on your own twice (after 3 days and 4 days).',
      achieved: conqueredItems.length >= 1,
      evidence:
        conqueredItems.length >= 1
          ? `${conqueredItems.length} conquered`
          : undefined,
    },
    {
      id: 'five-tricks-logged',
      title: '5 Tricks Logged',
      description: 'Saved 5 short trick notes to review before test day.',
      achieved: tricksLogged >= 5,
      evidence: `${Math.min(tricksLogged, 5)}/5 logged`,
    },
  ];

  for (const benchmark of pack.benchmarks) {
    const hit = fullMocks.find(
      (a) => typeof a.score === 'number' && a.score >= benchmark.scoreThreshold,
    );
    milestones.push({
      id: `benchmark-${benchmark.id}`,
      title: `Reached ${benchmark.label}`,
      description: benchmark.description,
      achieved: Boolean(hit),
      evidence: hit ? `${hit.score}/${hit.maxScore ?? pack.totalQuestions} (${hit.year})` : undefined,
    });
  }

  return milestones;
}

export function buildParentSummary(params: {
  readonly progress: ProgressData;
  readonly pack: IExamPack;
  readonly today: IsoDateString;
  readonly restDays: readonly DayOfWeek[];
}): ParentSummary {
  const { progress, pack, today, restDays } = params;
  const rhythm = computeWeeklyRhythm({
    activityLog: progress.activityLog,
    today,
    restDays,
  });

  const fullMocks = progress.attempts
    .filter((a) => a.packId === pack.id && a.status === 'completed' && a.mode === 'strict_mock')
    .sort((a, b) => (b.completedDate ?? '').localeCompare(a.completedDate ?? ''));

  const latest = fullMocks[0];
  const domainNames = new Map(pack.domains.map((d) => [d.id, d.name]));
  const conquered = progress.vault.filter(
    (v) => v.packId === pack.id && v.status === 'conquered',
  );
  const activeVaultCount = progress.vault.filter(
    (v) => v.packId === pack.id && v.status !== 'conquered',
  ).length;

  const conqueredCounts = new Map<string, number>();
  for (const item of conquered) {
    const name = domainNames.get(item.domainId) ?? item.domainId;
    conqueredCounts.set(name, (conqueredCounts.get(name) ?? 0) + 1);
  }

  const conqueredByDomain: ConqueredWeakSpot[] = Array.from(conqueredCounts.entries())
    .map(([domainName, count]) => ({ domainName, count }))
    .sort((a, b) => b.count - a.count);

  const starterOne =
    conqueredByDomain.length > 0
      ? `You solved ${conquered.length} Vault problem${conquered.length === 1 ? '' : 's'} on your own (including ${conqueredByDomain[0].domainName}). Which trick was easiest to spot the second time?`
      : activeVaultCount > 0
        ? `You have ${activeVaultCount} problem${activeVaultCount === 1 ? '' : 's'} in your Vault. Can you explain one trick note you wrote down?`
        : 'After finishing the baseline set, which questions felt faster than you expected?';

  const starterTwo =
    latest && typeof latest.score === 'number'
      ? `On the ${latest.year} mock (${latest.score}/${latest.maxScore ?? pack.totalQuestions}), how did flagging problems for Pass 2 feel with the 40-minute timer?`
      : `You practiced on ${rhythm.activeDays} of the last ${rhythm.windowDays} days. What time of day works best for a 20-minute session?`;

  return {
    rhythm,
    totalMockCount: fullMocks.length,
    latestMockScore:
      latest && typeof latest.score === 'number'
        ? {
            title: latest.title,
            score: latest.score,
            maxScore: latest.maxScore ?? pack.totalQuestions,
            completedDate: latest.completedDate,
          }
        : null,
    conqueredCount: conquered.length,
    activeVaultCount,
    conqueredByDomain,
    conversationStarters: [starterOne, starterTwo],
  };
}
