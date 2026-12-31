import type { IClock } from '../domain/ports/IClock';
import type { IsoDateString } from '../domain/types/common';

export class SystemClock implements IClock {
  nowMs(): number {
    return Date.now();
  }

  todayIso(): IsoDateString {
    const now = new Date();
    const y = String(now.getFullYear()).padStart(4, '0');
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  nowIso(): string {
    return new Date().toISOString();
  }
}
