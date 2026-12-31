import {
  TAPER_WINDOW_DAYS,
  VAULT_FIRST_DELAY_DAYS,
  VAULT_SECOND_DELAY_DAYS,
} from '../constants/rules';
import type { IIdGenerator } from '../ports/IIdGenerator';
import type { IsoDateString } from '../types/common';
import type { RootCause, VaultItem } from '../types/mistake';
import { addDays, diffDays } from '../utils/dateUtils';

export interface VaultUpsertInput {
  readonly packId: string;
  readonly year: number;
  readonly problemNumber: number;
  readonly domainId: string;
  readonly rootCause: RootCause;
  readonly trickNote: string;
  readonly subTopic?: string;
  readonly wasLuckyGuess: boolean;
}

export interface UpsertVaultParams {
  readonly items: readonly VaultItem[];
  readonly input: VaultUpsertInput;
  readonly today: IsoDateString;
  readonly examDate: IsoDateString;
  readonly idGenerator: IIdGenerator;
}

export interface RecordColdAttemptParams {
  readonly items: readonly VaultItem[];
  readonly key: string;
  readonly solvedCold: boolean;
  readonly usedHint: boolean;
  readonly today: IsoDateString;
  readonly examDate: IsoDateString;
  readonly idGenerator: IIdGenerator;
}

export function makeVaultKey(
  packId: string,
  year: number,
  problemNumber: number,
): string {
  return `${packId}:${year}:${problemNumber}`;
}

/** True during the final 48-hour taper window or on/after exam day. */
export function isInTaperOrPastExam(
  dateIso: IsoDateString,
  examDate: IsoDateString,
): boolean {
  return diffDays(dateIso, examDate) <= TAPER_WINDOW_DAYS;
}

function scheduleOrDefer(
  baseDate: IsoDateString,
  delayDays: number,
  examDate: IsoDateString,
): { nextDueDate: IsoDateString | null; taperDeferred: boolean } {
  const candidate = addDays(baseDate, delayDays);
  if (isInTaperOrPastExam(candidate, examDate)) {
    return { nextDueDate: null, taperDeferred: true };
  }
  return { nextDueDate: candidate, taperDeferred: false };
}

export function upsertVaultItem(params: UpsertVaultParams): readonly VaultItem[] {
  const { items, input, today, examDate, idGenerator } = params;
  const key = makeVaultKey(input.packId, input.year, input.problemNumber);
  const existingIndex = items.findIndex((item) => item.key === key);
  const schedule = scheduleOrDefer(today, VAULT_FIRST_DELAY_DAYS, examDate);
  const trimmedTrick = input.trickNote.trim();
  const trimmedSubTopic = input.subTopic?.trim() || undefined;

  const historyEntry = {
    id: idGenerator.nextId(),
    date: today,
    kind: input.wasLuckyGuess ? ('lucky_guess' as const) : ('logged' as const),
    ...(trimmedTrick ? { note: trimmedTrick } : {}),
  };

  if (existingIndex === -1) {
    const created: VaultItem = {
      key,
      packId: input.packId,
      year: input.year,
      problemNumber: input.problemNumber,
      domainId: input.domainId,
      rootCause: input.rootCause,
      trickNote: trimmedTrick,
      subTopic: trimmedSubTopic,
      wasLuckyGuess: input.wasLuckyGuess,
      status: 'active',
      firstLoggedAt: today,
      lastAttemptAt: today,
      nextDueDate: schedule.nextDueDate,
      taperDeferred: schedule.taperDeferred,
      attemptHistory: [historyEntry],
    };
    return [...items, created];
  }

  const existing = items[existingIndex];
  const updated: VaultItem = {
    ...existing,
    domainId: input.domainId,
    rootCause: input.rootCause,
    trickNote: trimmedTrick || existing.trickNote,
    subTopic: trimmedSubTopic ?? existing.subTopic,
    wasLuckyGuess: existing.wasLuckyGuess || input.wasLuckyGuess,
    status: 'active',
    lastAttemptAt: today,
    firstColdSolveAt: undefined,
    conqueredAt: undefined,
    nextDueDate: schedule.nextDueDate,
    taperDeferred: schedule.taperDeferred,
    attemptHistory: [...existing.attemptHistory, historyEntry],
  };

  return items.map((item, idx) => (idx === existingIndex ? updated : item));
}

export function recordColdAttempt(
  params: RecordColdAttemptParams,
): readonly VaultItem[] {
  const { items, key, solvedCold, usedHint, today, examDate, idGenerator } = params;
  const idx = items.findIndex((item) => item.key === key);
  if (idx === -1) {
    return items;
  }

  const item = items[idx];
  const historyEntry = {
    id: idGenerator.nextId(),
    date: today,
    kind: solvedCold ? ('cold_pass' as const) : ('cold_fail' as const),
    usedHint,
  };

  const nextHistory = [...item.attemptHistory, historyEntry];

  let updated: VaultItem;
  if (!solvedCold) {
    const schedule = scheduleOrDefer(today, VAULT_FIRST_DELAY_DAYS, examDate);
    updated = {
      ...item,
      status: 'active',
      lastAttemptAt: today,
      firstColdSolveAt: undefined,
      conqueredAt: undefined,
      nextDueDate: schedule.nextDueDate,
      taperDeferred: schedule.taperDeferred,
      attemptHistory: nextHistory,
    };
  } else if (item.status === 'active') {
    const schedule = scheduleOrDefer(today, VAULT_SECOND_DELAY_DAYS, examDate);
    updated = {
      ...item,
      status: 'resolved_once',
      lastAttemptAt: today,
      firstColdSolveAt: today,
      nextDueDate: schedule.nextDueDate,
      taperDeferred: schedule.taperDeferred,
      attemptHistory: nextHistory,
    };
  } else {
    updated = {
      ...item,
      status: 'conquered',
      lastAttemptAt: today,
      conqueredAt: today,
      nextDueDate: null,
      taperDeferred: false,
      attemptHistory: nextHistory,
    };
  }

  return items.map((entry, i) => (i === idx ? updated : entry));
}

/**
 * Returns Vault items due for cold re-solving today.
 * Strictly returns empty inside the final 48-hour taper or on/after examDate.
 */
export function getDueVaultItems(
  items: readonly VaultItem[],
  today: IsoDateString,
  examDate: IsoDateString,
): readonly VaultItem[] {
  if (isInTaperOrPastExam(today, examDate)) {
    return [];
  }
  return items
    .filter(
      (item) =>
        item.status !== 'conquered' &&
        !item.taperDeferred &&
        item.nextDueDate !== null &&
        diffDays(item.nextDueDate, today) >= 0,
    )
    .sort((a, b) => {
      const dueA = a.nextDueDate ?? '';
      const dueB = b.nextDueDate ?? '';
      if (dueA !== dueB) {
        return dueA.localeCompare(dueB);
      }
      return a.problemNumber - b.problemNumber;
    });
}

/** Items suitable for passive read-through in the Trick Playbook (never cold drills). */
export function getPlaybookItems(items: readonly VaultItem[]): readonly VaultItem[] {
  return [...items]
    .filter(
      (item) =>
        item.trickNote.trim().length > 0 ||
        item.taperDeferred ||
        item.status !== 'conquered',
    )
    .sort((a, b) => {
      const trickA = a.trickNote.trim().length > 0 ? 0 : 1;
      const trickB = b.trickNote.trim().length > 0 ? 0 : 1;
      if (trickA !== trickB) {
        return trickA - trickB;
      }
      return b.lastAttemptAt.localeCompare(a.lastAttemptAt);
    });
}
