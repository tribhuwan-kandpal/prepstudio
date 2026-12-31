import type { PositionBandId } from '../types/common';

export const BACKUP_SCHEMA_VERSION = 1 as const;

export const MAX_DAILY_ACTIVITIES = 3;

/** Final 48 hours before examDate (inclusive of examDate and past it). */
export const TAPER_WINDOW_DAYS = 2;

/** Below 10 days remaining, consolidate to two timed mocks without cutting mistake review. */
export const TIGHT_RUNWAY_DAYS = 10;

export const DRESS_REHEARSAL_MIN_PRETEST_DAYS = 3;

/** Days before the first cold re-solve of a newly logged or failed Vault item. */
export const VAULT_FIRST_DELAY_DAYS = 3;

/** Days after the first cold re-solve before the second (conquering) cold re-solve. */
export const VAULT_SECOND_DELAY_DAYS = 4;

export const RECENCY_WINDOW_DAYS = 7;
export const RECENCY_MULTIPLIER = 1.5;

export const WEEKLY_RHYTHM_WINDOW_DAYS = 7;
export const WEEKLY_RHYTHM_TARGET_DAYS = 5;

export const FINAL_WARNING_MS = 2 * 60 * 1000;

export const SPRINT_MAX_MINUTES = 20;
export const STANDARD_MAX_VAULT_BATCH = 3;
export const SPRINT_MAX_VAULT_BATCH = 2;

/**
 * Position-based priority heuristic for ranking weak spots.
 * NOTE: This reflects contest position (early/mid/late points opportunity),
 * not measured empirical difficulty of individual problems.
 */
export const POSITION_PRIORITY_HEURISTIC: Readonly<Record<PositionBandId, number>> = {
  early: 3.0,
  mid: 2.0,
  late: 1.0,
};

export const ROOT_CAUSE_LABELS = {
  concept_gap: 'Concept Gap',
  careless_arithmetic: 'Careless / Arithmetic',
  misread_question: 'Misread Question',
  ran_out_of_time: 'Ran Out of Time',
} as const;

export const DAY_OF_WEEK_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export const CHOICE_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;
