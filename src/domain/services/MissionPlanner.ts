import {
  DRESS_REHEARSAL_MIN_PRETEST_DAYS,
  MAX_DAILY_ACTIVITIES,
  SPRINT_MAX_VAULT_BATCH,
  STANDARD_MAX_VAULT_BATCH,
  TAPER_WINDOW_DAYS,
  TIGHT_RUNWAY_DAYS,
} from '../constants/rules';
import type { DayOfWeek, IsoDateString } from '../types/common';
import type {
  DailyMissionPlan,
  DailyMode,
  MissionItem,
  PrepPhase,
  WeakSpotSummary,
} from '../types/mission';
import type { IExamPack } from '../types/pack';
import type { ProgressData } from '../types/progress';
import { diffDays, getDayOfWeek } from '../utils/dateUtils';
import { getDueVaultItems, getPlaybookItems } from './SpacedRepetitionScheduler';
import { analyzeWeakSpots } from './WeakSpotAnalyzer';

export interface PlanTodayInput {
  readonly today: IsoDateString;
  readonly examDate: IsoDateString;
  readonly pack: IExamPack;
  readonly progress: ProgressData;
  readonly mode: DailyMode;
  readonly restDays: readonly DayOfWeek[];
  readonly overrideRestDay?: boolean;
}

const PHASE_COPY: Record<PrepPhase, { label: string; summary: string }> = {
  baseline_sample: {
    label: 'Phase 1 · Baseline Sample',
    summary:
      'Take an untimed set first to see which topics you know well and which need review.',
  },
  repair: {
    label: 'Phase 2 · Repair',
    summary:
      'Fix your top weak spots using Alcumus, Vault retries, and a timed mock.',
  },
  precision_pacing: {
    label: 'Phase 3 · Precision & Pacing',
    summary:
      'Practice two-pass timing with short Q11-Q18 sprints and keep reviewing Vault problems.',
  },
  dress_rehearsal_taper: {
    label: 'Phase 4 · Dress Rehearsal & Taper',
    summary:
      'Take your final timed mock at least 3 days before the test, then keep the last 48 hours light.',
  },
};

function hasCompletedMock(
  progress: ProgressData,
  packId: string,
  year: number,
  mode?: 'baseline_sample' | 'strict_mock',
): boolean {
  return progress.attempts.some(
    (a) =>
      a.packId === packId &&
      a.status === 'completed' &&
      a.year === year &&
      (mode ? a.mode === mode : a.mode === 'strict_mock'),
  );
}

function buildVaultMission(
  dueCount: number,
  mode: DailyMode,
): MissionItem {
  const cap = mode === 'sprint' ? SPRINT_MAX_VAULT_BATCH : STANDARD_MAX_VAULT_BATCH;
  const batch = Math.min(dueCount, cap);
  return {
    id: 'mission-vault-resolve',
    kind: 'vault_resolve',
    title: `Vault Retry (${batch} of ${dueCount} due)`,
    description:
      'Try each problem on your own before showing your Trick hint. Missed days never stack up.',
    estimatedMinutes: batch * 4,
    actionLabel: 'Open Vault',
    actionType: 'open_vault',
    badge: 'Vault Retry',
  };
}

function buildWeakSpotMission(
  spot: WeakSpotSummary,
  pack: IExamPack,
  mode: DailyMode,
): MissionItem {
  const { prescription } = spot;
  if (prescription.kind === 'alcumus_guide') {
    const chips = prescription.guide?.topicChips.slice(0, 2).join(', ');
    return {
      id: `mission-weak-${spot.key}`,
      kind: 'weak_spot_drill',
      title: `Repair: ${spot.domainName}`,
      description: chips
        ? `Open Alcumus and pick: ${chips}.`
        : prescription.summary,
      estimatedMinutes: mode === 'sprint' ? 12 : 18,
      actionLabel: 'Open Alcumus',
      actionType: 'open_external',
      externalUrl: prescription.externalUrl,
      fallbackUrl: pack.linkBuilder.getContestArchiveHubUrl(),
      badge: spot.rootCauseLabel,
    };
  }
  const target = prescription.launchTarget;
  return {
    id: `mission-weak-${spot.key}`,
    kind: prescription.kind === 'speed_pass' ? 'pacing_sprint' : 'weak_spot_drill',
    title: prescription.title,
    description: prescription.summary,
    estimatedMinutes: mode === 'sprint' ? 12 : (target?.durationMinutes ?? 15),
    actionLabel: 'Start Sprint',
    actionType: 'launch_exam',
    launchTarget: target,
    badge: spot.rootCauseLabel,
  };
}

function buildTaperMissions(pack: IExamPack, progress: ProgressData): readonly MissionItem[] {
  const { taperWarmupYear, taperWarmupStartQ, taperWarmupEndQ, taperWarmupCount } =
    pack.schedule;
  const playbookCount = getPlaybookItems(progress.vault).length;

  return [
    {
      id: 'mission-taper-playbook',
      kind: 'playbook_review',
      title: 'Read Your Trick Playbook',
      description:
        playbookCount > 0
          ? `Read your ${playbookCount} saved trick note${playbookCount === 1 ? '' : 's'}. Keep the last 48 hours light, with no hard mocks or timed drills.`
          : 'Read the 1-page Formula & Strategy Card. No heavy mocks in the final 48 hours.',
      estimatedMinutes: 8,
      actionLabel: playbookCount > 0 ? 'Open Playbook' : 'Open Formula Card',
      actionType: playbookCount > 0 ? 'open_playbook' : 'open_formula_card',
      badge: 'Final 48 Hours',
    },
    {
      id: 'mission-taper-warmup',
      kind: 'taper_warmup',
      title: `Optional ${taperWarmupCount}-Problem Confidence Warmup`,
      description: `Easy untimed Q${taperWarmupStartQ}-Q${taperWarmupEndQ} warmup (${taperWarmupYear}) to stay sharp before the test.`,
      estimatedMinutes: 8,
      actionLabel: 'Start Warmup',
      actionType: 'launch_exam',
      launchTarget: {
        year: taperWarmupYear,
        mode: 'taper_warmup',
        startQ: taperWarmupStartQ,
        endQ: taperWarmupEndQ,
        count: taperWarmupCount,
        title: `${taperWarmupYear} Confidence Warmup (${taperWarmupCount} Qs)`,
      },
      badge: 'Optional',
    },
  ];
}

function determinePhase(
  daysRemaining: number,
  isTightRunway: boolean,
  hasBaseline: boolean,
  hasRepairMock: boolean,
  hasPrecisionMock: boolean,
): PrepPhase {
  if (daysRemaining <= TAPER_WINDOW_DAYS) {
    return 'dress_rehearsal_taper';
  }
  if (isTightRunway) {
    return hasPrecisionMock ? 'dress_rehearsal_taper' : 'precision_pacing';
  }
  if (!hasBaseline) {
    return 'baseline_sample';
  }
  if (!hasRepairMock) {
    return 'repair';
  }
  if (!hasPrecisionMock && daysRemaining > 6) {
    return 'precision_pacing';
  }
  return 'dress_rehearsal_taper';
}

function buildRestDayPlan(
  today: IsoDateString,
  examDate: IsoDateString,
  daysRemaining: number,
  phase: PrepPhase,
  mode: DailyMode,
  isTaperWindow: boolean,
  isTightRunway: boolean,
  pack: IExamPack,
): DailyMissionPlan {
  const item: MissionItem = {
    id: 'mission-rest-playbook',
    kind: 'playbook_review',
    title: 'Rest Day · Optional 5-Min Trick Skim',
    description:
      'Rest days are part of the plan. Take a break, or read your notes for 5 minutes if you want.',
    estimatedMinutes: 5,
    actionLabel: 'Open Formula Card',
    actionType: 'open_formula_card',
    fallbackUrl: pack.linkBuilder.getContestArchiveHubUrl(),
    badge: 'Rest Day',
  };
  return {
    today,
    examDate,
    daysRemaining,
    phase,
    phaseLabel: PHASE_COPY[phase].label,
    phaseSummary: PHASE_COPY[phase].summary,
    mode,
    isRestDay: true,
    isTaperWindow,
    isTightRunway,
    isExamDayOrPast: daysRemaining <= 0,
    totalEstimatedMinutes: 0,
    items: [item],
  };
}

function buildMockMission(
  year: number,
  label: string,
  description: string,
  pack: IExamPack,
): MissionItem {
  return {
    id: `mission-mock-${year}`,
    kind: 'timed_mock',
    title: label,
    description,
    estimatedMinutes: pack.defaultDurationMinutes,
    actionLabel: 'Open Cockpit',
    actionType: 'launch_exam',
    launchTarget: {
      year,
      mode: 'strict_mock',
      startQ: 1,
      endQ: pack.totalQuestions,
      durationMinutes: pack.defaultDurationMinutes,
      title: `${year} Full Timed Mock`,
    },
    fallbackUrl: pack.linkBuilder.getContestArchiveHubUrl(),
    badge: 'Strict Timed',
  };
}

export function planToday(input: PlanTodayInput): DailyMissionPlan {
  const {
    today,
    examDate,
    pack,
    progress,
    mode,
    restDays,
    overrideRestDay = false,
  } = input;

  const daysRemaining = diffDays(today, examDate);
  const isExamDayOrPast = daysRemaining <= 0;
  const isTaperWindow = daysRemaining <= TAPER_WINDOW_DAYS;
  const isTightRunway = daysRemaining < TIGHT_RUNWAY_DAYS && !isTaperWindow;

  const { schedule } = pack;
  const hasBaseline = hasCompletedMock(
    progress,
    pack.id,
    schedule.baselineYear,
    'baseline_sample',
  );
  const hasRepairMock = hasCompletedMock(progress, pack.id, schedule.repairMockYear);
  const hasPrecisionMock = hasCompletedMock(
    progress,
    pack.id,
    schedule.precisionMockYear,
  );
  const hasDressRehearsal = hasCompletedMock(
    progress,
    pack.id,
    schedule.dressRehearsalMockYear,
  );

  const phase = determinePhase(
    daysRemaining,
    isTightRunway,
    hasBaseline,
    hasRepairMock,
    hasPrecisionMock,
  );

  const isScheduledRestDay = restDays.includes(getDayOfWeek(today));
  if (isScheduledRestDay && !overrideRestDay && !isTaperWindow) {
    return buildRestDayPlan(
      today,
      examDate,
      daysRemaining,
      phase,
      mode,
      isTaperWindow,
      isTightRunway,
      pack,
    );
  }

  if (isTaperWindow) {
    const items = buildTaperMissions(pack, progress).slice(0, MAX_DAILY_ACTIVITIES);
    return {
      today,
      examDate,
      daysRemaining,
      phase: 'dress_rehearsal_taper',
      phaseLabel: isExamDayOrPast
        ? 'Test Day · Stay Calm'
        : PHASE_COPY.dress_rehearsal_taper.label,
      phaseSummary: isExamDayOrPast
        ? 'You are ready. Read your Trick Playbook if you want, and follow your two-pass plan on the test.'
        : 'Final 48 hours: read your Trick Playbook and try an optional light warmup. No hard mocks or retries.',
      mode,
      isRestDay: false,
      isTaperWindow: true,
      isTightRunway: false,
      isExamDayOrPast,
      totalEstimatedMinutes: items.reduce((sum, i) => sum + i.estimatedMinutes, 0),
      items,
    };
  }

  const dueVault = getDueVaultItems(progress.vault, today, examDate);
  const weakSpots = analyzeWeakSpots({
    mistakes: progress.mistakes,
    pack,
    today,
  });

  const items: MissionItem[] = [];

  // Tight runway (< 10 days): keep Vault mistake review first, consolidate to 2 mocks (2025 + 2026).
  if (isTightRunway) {
    if (dueVault.length > 0) {
      items.push(buildVaultMission(dueVault.length, mode));
    }
    if (mode === 'standard') {
      const [firstMockYear, secondMockYear] = schedule.tightRunwayMockYears;
      const doneFirst = hasCompletedMock(progress, pack.id, firstMockYear);
      const doneSecond =
        secondMockYear !== undefined
          ? hasCompletedMock(progress, pack.id, secondMockYear)
          : true;

      if (!doneFirst && firstMockYear !== undefined) {
        items.push(
          buildMockMission(
            firstMockYear,
            `${firstMockYear} Timed Mock (Tight Runway)`,
            `Consolidated 2-mock plan (${schedule.tightRunwayMockYears.join(' + ')}) so mistake review stays intact.`,
            pack,
          ),
        );
      } else if (
        !doneSecond &&
        secondMockYear !== undefined &&
        daysRemaining >= DRESS_REHEARSAL_MIN_PRETEST_DAYS
      ) {
        items.push(
          buildMockMission(
            secondMockYear,
            `${secondMockYear} Dress Rehearsal Mock`,
            'Final timed mock with at least 3 days left before test day.',
            pack,
          ),
        );
      }
    }
    if (weakSpots.length > 0 && items.length < MAX_DAILY_ACTIVITIES) {
      items.push(buildWeakSpotMission(weakSpots[0], pack, mode));
    }
  } else if (phase === 'baseline_sample') {
    if (mode === 'standard') {
      items.push({
        id: 'mission-baseline-sample',
        kind: 'baseline',
        title: `Untimed ${schedule.baselineYear} Baseline (Q${schedule.baselineStartQ}-Q${schedule.baselineEndQ})`,
        description:
          'No timer. Solve all 25 questions to see which topics come back fast, then log any misses in 15 seconds.',
        estimatedMinutes: 40,
        actionLabel: 'Start Baseline',
        actionType: 'launch_exam',
        launchTarget: {
          year: schedule.baselineYear,
          mode: 'baseline_sample',
          startQ: schedule.baselineStartQ,
          endQ: schedule.baselineEndQ,
          title: `${schedule.baselineYear} Baseline Sample (Q${schedule.baselineStartQ}-Q${schedule.baselineEndQ})`,
        },
        fallbackUrl: pack.linkBuilder.getContestArchiveHubUrl(),
        badge: `${schedule.baselineEndQ - schedule.baselineStartQ + 1} Qs · Untimed`,
      });
    } else {
      items.push({
        id: 'mission-baseline-sprint',
        kind: 'baseline',
        title: `${schedule.baselineYear} Baseline Part 1 (Q1-Q12)`,
        description:
          'Quick 15-minute start with no timer (12 of 25 Qs). Save Q13-Q25 for later.',
        estimatedMinutes: 15,
        actionLabel: 'Start Sprint',
        actionType: 'launch_exam',
        launchTarget: {
          year: schedule.baselineYear,
          mode: 'baseline_sample',
          startQ: 1,
          endQ: 12,
          title: `${schedule.baselineYear} Baseline Part 1 (Q1-Q12)`,
        },
        fallbackUrl: pack.linkBuilder.getContestArchiveHubUrl(),
        badge: '12 of 25 Qs · Sprint',
      });
    }
    if (dueVault.length > 0) {
      items.push(buildVaultMission(dueVault.length, mode));
    } else {
      items.push({
        id: 'mission-formula-preview',
        kind: 'formula_skim',
        title: 'Skim the 1-Page Formula Card',
        description:
          'Quick 5-minute check of common triangles, divisibility rules, and two-pass pacing.',
        estimatedMinutes: 5,
        actionLabel: 'Open Formula Card',
        actionType: 'open_formula_card',
        badge: 'Reference',
      });
    }
  } else if (phase === 'repair') {
    if (mode === 'standard' && !hasRepairMock) {
      items.push(
        buildMockMission(
          schedule.repairMockYear,
          `${schedule.repairMockYear} Full Timed Mock`,
          'Practice two-pass timing with the 40-minute clock and Formula Card locked.',
          pack,
        ),
      );
    }
    if (dueVault.length > 0 && items.length < MAX_DAILY_ACTIVITIES) {
      items.push(buildVaultMission(dueVault.length, mode));
    }
    if (weakSpots.length > 0 && items.length < MAX_DAILY_ACTIVITIES) {
      items.push(buildWeakSpotMission(weakSpots[0], pack, mode));
    }
  } else if (phase === 'precision_pacing') {
    if (mode === 'standard' && !hasPrecisionMock) {
      items.push(
        buildMockMission(
          schedule.precisionMockYear,
          `${schedule.precisionMockYear} Full Timed Mock`,
          'Use F (Flag for Pass 2) and G (Guess) to protect your early-question accuracy.',
          pack,
        ),
      );
    }
    if (items.length < MAX_DAILY_ACTIVITIES) {
      items.push({
        id: 'mission-pacing-sprint',
        kind: 'pacing_sprint',
        title: `15-min Pacing Sprint (${schedule.pacingSprintYear} Q${schedule.pacingSprintStartQ}–Q${schedule.pacingSprintEndQ})`,
        description:
          'Short Q11-Q18 practice to get faster at deciding when to flag a problem.',
        estimatedMinutes: 15,
        actionLabel: 'Start Sprint',
        actionType: 'launch_exam',
        launchTarget: {
          year: schedule.pacingSprintYear,
          mode: 'pacing_sprint',
          startQ: schedule.pacingSprintStartQ,
          endQ: schedule.pacingSprintEndQ,
          durationMinutes: 15,
          title: `${schedule.pacingSprintYear} Q${schedule.pacingSprintStartQ}–Q${schedule.pacingSprintEndQ} Pacing Sprint`,
        },
        badge: 'Optional',
      });
    }
    if (dueVault.length > 0 && items.length < MAX_DAILY_ACTIVITIES) {
      items.push(buildVaultMission(dueVault.length, mode));
    }
  } else {
    // dress_rehearsal_taper (> 2 days out)
    if (
      mode === 'standard' &&
      !hasDressRehearsal &&
      daysRemaining >= DRESS_REHEARSAL_MIN_PRETEST_DAYS
    ) {
      items.push(
        buildMockMission(
          schedule.dressRehearsalMockYear,
          `${schedule.dressRehearsalMockYear} Dress Rehearsal Mock`,
          'Full 40-minute run with test-day timing and zero blanks at the end.',
          pack,
        ),
      );
    }
    if (dueVault.length > 0 && items.length < MAX_DAILY_ACTIVITIES) {
      items.push(buildVaultMission(dueVault.length, mode));
    }
    if (weakSpots.length > 0 && items.length < MAX_DAILY_ACTIVITIES) {
      items.push(buildWeakSpotMission(weakSpots[0], pack, mode));
    }
  }

  // Fallback if user cleared mocks and has no due Vault items yet.
  if (items.length === 0) {
    items.push({
      id: 'mission-playbook-calm',
      kind: 'playbook_review',
      title: 'Review Your Trick Playbook & Alcumus',
      description:
        "You finished today's tasks. Read your saved tricks or do a short Alcumus practice.",
      estimatedMinutes: 12,
      actionLabel: 'Open Alcumus',
      actionType: 'open_external',
      externalUrl: pack.linkBuilder.getPracticePlatformUrl(),
      fallbackUrl: pack.linkBuilder.getContestArchiveHubUrl(),
      badge: 'Caught Up',
    });
  }

  const capped = items.slice(0, MAX_DAILY_ACTIVITIES);
  return {
    today,
    examDate,
    daysRemaining,
    phase,
    phaseLabel: PHASE_COPY[phase].label,
    phaseSummary: PHASE_COPY[phase].summary,
    mode,
    isRestDay: false,
    isTaperWindow: false,
    isTightRunway,
    isExamDayOrPast,
    totalEstimatedMinutes: capped.reduce((sum, i) => sum + i.estimatedMinutes, 0),
    items: capped,
  };
}
