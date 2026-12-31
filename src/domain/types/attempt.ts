import type { ChoiceLetter, IsoDateString } from './common';

export type AttemptMode =
  | 'strict_mock'
  | 'baseline_sample'
  | 'pacing_sprint'
  | 'speed_pass'
  | 'accuracy_sprint'
  | 'taper_warmup'
  | 'free_practice';

export type AttemptStatus = 'in_progress' | 'grading' | 'completed';

export type InteractionState = 'unseen' | 'answered' | 'flagged' | 'reviewed';

export type ConfidenceLevel = 'confident' | 'guess';

export type QuestionOutcome = 'correct' | 'incorrect' | 'blank';

export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed' | 'expired';

export interface TimerState {
  readonly durationMs: number;
  readonly startedAtMs: number | null;
  readonly accumulatedPausedMs: number;
  readonly pausedAtMs: number | null;
  readonly endedAtMs: number | null;
  readonly status: TimerStatus;
  readonly pauseCount?: number;
}

export interface AttemptQuestion {
  readonly number: number;
  readonly selectedChoice: ChoiceLetter | null;
  readonly interactionState: InteractionState;
  readonly confidence: ConfidenceLevel;
  readonly outcome?: QuestionOutcome;
  readonly loggedToVault?: boolean;
}

export interface ExamAttempt {
  readonly id: string;
  readonly packId: string;
  readonly year: number;
  readonly mode: AttemptMode;
  readonly status: AttemptStatus;
  readonly title: string;
  readonly questionNumbers: readonly number[];
  readonly isUntimed: boolean;
  readonly timer: TimerState;
  readonly questions: readonly AttemptQuestion[];
  readonly createdAt: string;
  readonly completedAt?: string;
  readonly completedDate?: IsoDateString;
  readonly score?: number;
  readonly maxScore?: number;
  readonly usedTwoPassFlagging?: boolean;
  readonly zeroBlanks?: boolean;
  readonly answerKeyInput?: string;
}
