import type { IsoDateString } from './common';

export type RootCause =
  | 'concept_gap'
  | 'careless_arithmetic'
  | 'misread_question'
  | 'ran_out_of_time';

export interface MistakeLogEntry {
  readonly id: string;
  readonly packId: string;
  readonly year: number;
  readonly problemNumber: number;
  readonly domainId: string;
  readonly rootCause: RootCause;
  readonly trickNote: string;
  readonly subTopic?: string;
  readonly wasLuckyGuess: boolean;
  readonly loggedAt: IsoDateString;
  readonly attemptId?: string;
}

export type VaultStatus = 'active' | 'resolved_once' | 'conquered';

export interface VaultAttemptRecord {
  readonly id: string;
  readonly date: IsoDateString;
  readonly kind: 'logged' | 'lucky_guess' | 'cold_pass' | 'cold_fail';
  readonly usedHint?: boolean;
  readonly note?: string;
}

export interface VaultItem {
  readonly key: string;
  readonly packId: string;
  readonly year: number;
  readonly problemNumber: number;
  readonly domainId: string;
  readonly rootCause: RootCause;
  readonly trickNote: string;
  readonly subTopic?: string;
  readonly wasLuckyGuess: boolean;
  readonly status: VaultStatus;
  readonly firstLoggedAt: IsoDateString;
  readonly lastAttemptAt: IsoDateString;
  readonly firstColdSolveAt?: IsoDateString;
  readonly conqueredAt?: IsoDateString;
  readonly nextDueDate: IsoDateString | null;
  readonly taperDeferred: boolean;
  readonly attemptHistory: readonly VaultAttemptRecord[];
}
