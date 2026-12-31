import type { DayOfWeek, IsoDateString } from './common';
import type { DailyMode } from './mission';

export type ThemeMode = 'light' | 'dark';

export interface UserSettings {
  readonly activePackId: string;
  readonly examDate: IsoDateString;
  readonly examDateConfirmed: boolean;
  readonly restDays: readonly DayOfWeek[];
  readonly dailyMode: DailyMode;
  readonly theme: ThemeMode;
  readonly onboardingCompleted: boolean;
}

export type ActivityKind =
  | 'attempt_completed'
  | 'mistake_logged'
  | 'vault_resolve'
  | 'playbook_read';

export interface ActivityLogEntry {
  readonly id: string;
  readonly date: IsoDateString;
  readonly kind: ActivityKind;
  readonly refId?: string;
}
