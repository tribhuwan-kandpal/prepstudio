import type {
  ContestMetadata,
  PacingCueRule,
  PackScheduleConfig,
  PositionBandRule,
  TargetBenchmark,
} from '../../domain/types/pack';
import { AMC8_ALLOWED_YEARS } from './AoPSResourceLinkBuilder';

export const AMC8_CONTESTS: readonly ContestMetadata[] = AMC8_ALLOWED_YEARS.map((year) => ({
  year,
  label: `${year} AMC 8`,
  totalQuestions: 25,
  durationMinutes: 40,
  notes:
    year === 2022
      ? 'Recommended untimed baseline paper (all 25 questions).'
      : year === 2023
        ? 'Great pool for Q11–Q18 pacing sprints.'
        : year === 2024
          ? 'Phase 2 repair full timed mock.'
          : year === 2025
            ? 'Phase 3 precision full timed mock.'
            : year === 2026
              ? 'Phase 4 dress rehearsal mock (at least 3 days pre-test).'
              : 'Extra archive paper for targeted practice.',
}));

export const AMC8_POSITION_BANDS: readonly PositionBandRule[] = [
  { id: 'early', label: 'Q1–Q10', minQuestion: 1, maxQuestion: 10 },
  { id: 'mid', label: 'Q11–Q18', minQuestion: 11, maxQuestion: 18 },
  { id: 'late', label: 'Q19–Q25', minQuestion: 19, maxQuestion: 25 },
];

export const AMC8_PACING_CUES: readonly PacingCueRule[] = [
  {
    id: 'start',
    elapsedMinutes: 0,
    message: 'Pass 1: Work Q1-Q10 carefully (~12 min target). Flag hard problems with F.',
  },
  {
    id: 'q10-check',
    elapsedMinutes: 12,
    message: '12 min mark · Q1–Q10 checkpoint. Keep moving into Q11–Q15 (~22 min target).',
  },
  {
    id: 'q15-check',
    elapsedMinutes: 22,
    message: '22 min mark · Q11–Q15 checkpoint. Pick your best Q16–Q25 shots or start Pass 2.',
  },
  {
    id: 'pass-two',
    elapsedMinutes: 30,
    message: '10 min left · Great time to switch to Flagged & Unanswered questions.',
  },
];

export const AMC8_BENCHMARKS: readonly TargetBenchmark[] = [
  {
    id: 'achievement-roll',
    label: '15+ Achievement Roll Target',
    scoreThreshold: 15,
    description: 'Personal Grade 6 & below benchmark (official MAA cutoffs vary yearly).',
  },
  {
    id: 'stretch-goal',
    label: '18+ Personal Stretch Goal',
    scoreThreshold: 18,
    description: 'Personal stretch target. Official Honor Roll cutoffs change each year.',
  },
];

export const AMC8_SCHEDULE: PackScheduleConfig = {
  baselineYear: 2022,
  baselineStartQ: 1,
  baselineEndQ: 25,
  repairMockYear: 2024,
  precisionMockYear: 2025,
  dressRehearsalMockYear: 2026,
  tightRunwayMockYears: [2025, 2026],
  pacingSprintYear: 2023,
  pacingSprintStartQ: 11,
  pacingSprintEndQ: 18,
  taperWarmupYear: 2019,
  taperWarmupStartQ: 1,
  taperWarmupEndQ: 5,
  taperWarmupCount: 5,
  accuracySprintYear: 2020,
  accuracySprintStartQ: 1,
  accuracySprintEndQ: 12,
  speedPassYear: 2018,
  speedPassStartQ: 1,
  speedPassEndQ: 10,
  speedPassDurationMinutes: 12,
};
