import type { DayOfWeek, IsoDateString } from '../types/common';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function isValidIsoDate(value: string): value is IsoDateString {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function parseIsoDateUtc(iso: IsoDateString): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatUtcDateIso(date: Date): IsoDateString {
  const y = String(date.getUTCFullYear()).padStart(4, '0');
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso: IsoDateString, days: number): IsoDateString {
  const dt = parseIsoDateUtc(iso);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatUtcDateIso(dt);
}

/** Returns whole calendar days from `fromIso` to `toIso` (positive if `toIso` is later). */
export function diffDays(fromIso: IsoDateString, toIso: IsoDateString): number {
  const fromMs = parseIsoDateUtc(fromIso).getTime();
  const toMs = parseIsoDateUtc(toIso).getTime();
  return Math.round((toMs - fromMs) / MS_PER_DAY);
}

export function getDayOfWeek(iso: IsoDateString): DayOfWeek {
  return parseIsoDateUtc(iso).getUTCDay() as DayOfWeek;
}

/** True when `dateIso` is within the last `days` calendar days ending on `todayIso` (inclusive). */
export function isWithinLastNDays(
  dateIso: IsoDateString,
  todayIso: IsoDateString,
  days: number,
): boolean {
  const delta = diffDays(dateIso, todayIso);
  return delta >= 0 && delta < days;
}

export function formatDurationMs(ms: number): string {
  const clamped = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
