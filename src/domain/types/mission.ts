import type { IsoDateString } from './common';
import type { AttemptMode } from './attempt';
import type { RootCause } from './mistake';
import type { AlcumusFocusGuide } from './pack';

export type DailyMode = 'standard' | 'sprint';

export type PrepPhase =
  | 'baseline_sample'
  | 'repair'
  | 'precision_pacing'
  | 'dress_rehearsal_taper';

export type MissionKind =
  | 'baseline'
  | 'timed_mock'
  | 'vault_resolve'
  | 'weak_spot_drill'
  | 'pacing_sprint'
  | 'playbook_review'
  | 'taper_warmup'
  | 'formula_skim';

export interface MissionLaunchTarget {
  readonly year: number;
  readonly mode: AttemptMode;
  readonly startQ: number;
  readonly endQ: number;
  readonly count?: number;
  readonly durationMinutes?: number;
  readonly title: string;
}

export interface MissionItem {
  readonly id: string;
  readonly kind: MissionKind;
  readonly title: string;
  readonly description: string;
  readonly estimatedMinutes: number;
  readonly actionLabel: string;
  readonly actionType: 'launch_exam' | 'open_vault' | 'open_playbook' | 'open_external' | 'open_formula_card';
  readonly launchTarget?: MissionLaunchTarget;
  readonly externalUrl?: string;
  readonly fallbackUrl?: string;
  readonly badge?: string;
}

export interface DailyMissionPlan {
  readonly today: IsoDateString;
  readonly examDate: IsoDateString;
  readonly daysRemaining: number;
  readonly phase: PrepPhase;
  readonly phaseLabel: string;
  readonly phaseSummary: string;
  readonly mode: DailyMode;
  readonly isRestDay: boolean;
  readonly isTaperWindow: boolean;
  readonly isTightRunway: boolean;
  readonly isExamDayOrPast: boolean;
  readonly totalEstimatedMinutes: number;
  readonly items: readonly MissionItem[];
}

export type PrescriptionKind = 'alcumus_guide' | 'accuracy_sprint' | 'speed_pass';

export interface Prescription {
  readonly kind: PrescriptionKind;
  readonly title: string;
  readonly summary: string;
  readonly guide?: AlcumusFocusGuide;
  readonly externalUrl?: string;
  readonly secondaryUrl?: string;
  readonly preflightChecklist?: readonly string[];
  readonly launchTarget?: MissionLaunchTarget;
}

export interface WeakSpotProblemRef {
  readonly year: number;
  readonly problemNumber: number;
  readonly loggedAt: IsoDateString;
  readonly wasLuckyGuess: boolean;
}

export interface WeakSpotSummary {
  readonly key: string;
  readonly domainId: string;
  readonly domainName: string;
  readonly rootCause: RootCause;
  readonly rootCauseLabel: string;
  readonly count: number;
  readonly luckyGuessCount: number;
  readonly recentCount: number;
  readonly priorityScore: number;
  readonly recentProblemRefs: readonly WeakSpotProblemRef[];
  readonly prescription: Prescription;
}
