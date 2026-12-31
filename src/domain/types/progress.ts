import type { ExamAttempt } from './attempt';
import type { MistakeLogEntry, VaultItem } from './mistake';
import type { ActivityLogEntry, UserSettings } from './settings';
import type { IsoDateString } from './common';

export interface ProgressData {
  readonly attempts: readonly ExamAttempt[];
  readonly vault: readonly VaultItem[];
  readonly mistakes: readonly MistakeLogEntry[];
  readonly activityLog: readonly ActivityLogEntry[];
}

export interface RhythmDay {
  readonly date: IsoDateString;
  readonly label: string;
  readonly active: boolean;
  readonly isRestDay: boolean;
  readonly isToday: boolean;
}

export interface WeeklyRhythm {
  readonly windowDays: number;
  readonly activeDays: number;
  readonly targetDays: number;
  readonly metTarget: boolean;
  readonly days: readonly RhythmDay[];
}

export interface ProcessMilestone {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly achieved: boolean;
  readonly evidence?: string;
}

export interface ConqueredWeakSpot {
  readonly domainName: string;
  readonly count: number;
}

export interface ParentSummary {
  readonly rhythm: WeeklyRhythm;
  readonly totalMockCount: number;
  readonly latestMockScore: {
    readonly title: string;
    readonly score: number;
    readonly maxScore: number;
    readonly completedDate?: IsoDateString;
  } | null;
  readonly conqueredCount: number;
  readonly activeVaultCount: number;
  readonly conqueredByDomain: readonly ConqueredWeakSpot[];
  readonly conversationStarters: readonly [string, string];
}

export interface BackupPayload {
  readonly schemaVersion: 1;
  readonly exportedAt: string;
  readonly activePackId: string;
  readonly settings: UserSettings;
  readonly attempts: readonly ExamAttempt[];
  readonly vault: readonly VaultItem[];
  readonly mistakes: readonly MistakeLogEntry[];
  readonly activityLog: readonly ActivityLogEntry[];
}
