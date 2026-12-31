import type { IsoDateString } from '../types/common';

export interface IClock {
  nowMs(): number;
  todayIso(): IsoDateString;
  nowIso(): string;
}
