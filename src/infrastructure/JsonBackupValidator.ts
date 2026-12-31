import { BACKUP_SCHEMA_VERSION } from '../domain/constants/rules';
import type { BackupPayload } from '../domain/types/progress';
import { isValidIsoDate } from '../domain/utils/dateUtils';

export type ValidationResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: string };

const VALID_MODES = new Set(['standard', 'sprint']);
const VALID_THEMES = new Set(['light', 'dark']);
const VALID_ATTEMPT_MODES = new Set([
  'strict_mock',
  'baseline_sample',
  'pacing_sprint',
  'speed_pass',
  'accuracy_sprint',
  'taper_warmup',
  'free_practice',
]);
const VALID_ATTEMPT_STATUS = new Set(['in_progress', 'grading', 'completed']);
const VALID_TIMER_STATUS = new Set(['idle', 'running', 'paused', 'completed', 'expired']);
const VALID_CHOICES = new Set(['A', 'B', 'C', 'D', 'E']);
const VALID_INTERACTION_STATES = new Set(['unseen', 'answered', 'flagged', 'reviewed']);
const VALID_CONFIDENCE = new Set(['confident', 'guess']);
const VALID_OUTCOMES = new Set(['correct', 'incorrect', 'blank']);
const VALID_ROOT_CAUSES = new Set([
  'concept_gap',
  'careless_arithmetic',
  'misread_question',
  'ran_out_of_time',
]);
const VALID_VAULT_STATUS = new Set(['active', 'resolved_once', 'conquered']);
const VALID_HISTORY_KINDS = new Set(['logged', 'lucky_guess', 'cold_pass', 'cold_fail']);
const VALID_ACTIVITY_KINDS = new Set([
  'attempt_completed',
  'mistake_logged',
  'vault_resolve',
  'playbook_read',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function validateSettings(raw: unknown): string | null {
  if (!isRecord(raw)) return 'Missing or invalid "settings" object.';
  if (!isString(raw.activePackId) || !raw.activePackId) return 'settings.activePackId must be a non-empty string.';
  if (!isString(raw.examDate) || !isValidIsoDate(raw.examDate)) return 'settings.examDate must be a valid YYYY-MM-DD date.';
  if (typeof raw.examDateConfirmed !== 'boolean') return 'settings.examDateConfirmed must be a boolean.';
  if (!Array.isArray(raw.restDays) || !raw.restDays.every((d) => isFiniteNumber(d) && Number.isInteger(d) && d >= 0 && d <= 6)) {
    return 'settings.restDays must be an array of integers from 0 to 6.';
  }
  if (!isString(raw.dailyMode) || !VALID_MODES.has(raw.dailyMode)) return 'settings.dailyMode must be "standard" or "sprint".';
  if (!isString(raw.theme) || !VALID_THEMES.has(raw.theme)) return 'settings.theme must be "light" or "dark".';
  if (typeof raw.onboardingCompleted !== 'boolean') return 'settings.onboardingCompleted must be a boolean.';
  return null;
}

function validateAttempt(raw: unknown, index: number): string | null {
  const prefix = `attempts[${index}]`;
  if (!isRecord(raw)) return `${prefix} must be an object.`;
  if (!isString(raw.id) || !raw.id) return `${prefix}.id must be a non-empty string.`;
  if (!isString(raw.packId) || !raw.packId) return `${prefix}.packId must be a non-empty string.`;
  if (!isFiniteNumber(raw.year) || !Number.isInteger(raw.year)) return `${prefix}.year must be an integer.`;
  if (!isString(raw.mode) || !VALID_ATTEMPT_MODES.has(raw.mode)) return `${prefix}.mode is invalid.`;
  if (!isString(raw.status) || !VALID_ATTEMPT_STATUS.has(raw.status)) return `${prefix}.status is invalid.`;
  if (!isString(raw.title)) return `${prefix}.title must be a string.`;
  if (typeof raw.isUntimed !== 'boolean') return `${prefix}.isUntimed must be a boolean.`;
  if (!Array.isArray(raw.questionNumbers) || !raw.questionNumbers.every((n) => isFiniteNumber(n) && Number.isInteger(n))) {
    return `${prefix}.questionNumbers must be an array of integers.`;
  }
  if (!isRecord(raw.timer)) return `${prefix}.timer must be an object.`;
  if (!isFiniteNumber(raw.timer.durationMs) || !isFiniteNumber(raw.timer.accumulatedPausedMs)) {
    return `${prefix}.timer durations must be numbers.`;
  }
  if (!isString(raw.timer.status) || !VALID_TIMER_STATUS.has(raw.timer.status)) {
    return `${prefix}.timer.status is invalid.`;
  }
  if (!Array.isArray(raw.questions)) return `${prefix}.questions must be an array.`;
  for (let qi = 0; qi < raw.questions.length; qi += 1) {
    const q = raw.questions[qi];
    if (!isRecord(q)) return `${prefix}.questions[${qi}] must be an object.`;
    if (!isFiniteNumber(q.number)) return `${prefix}.questions[${qi}].number must be a number.`;
    if (q.selectedChoice !== null && (!isString(q.selectedChoice) || !VALID_CHOICES.has(q.selectedChoice))) {
      return `${prefix}.questions[${qi}].selectedChoice is invalid.`;
    }
    if (!isString(q.interactionState) || !VALID_INTERACTION_STATES.has(q.interactionState)) {
      return `${prefix}.questions[${qi}].interactionState is invalid.`;
    }
    if (!isString(q.confidence) || !VALID_CONFIDENCE.has(q.confidence)) {
      return `${prefix}.questions[${qi}].confidence is invalid.`;
    }
    if (q.outcome !== undefined && (!isString(q.outcome) || !VALID_OUTCOMES.has(q.outcome))) {
      return `${prefix}.questions[${qi}].outcome is invalid.`;
    }
  }
  return null;
}

function validateVaultItem(raw: unknown, index: number): string | null {
  const prefix = `vault[${index}]`;
  if (!isRecord(raw)) return `${prefix} must be an object.`;
  if (!isString(raw.key) || !raw.key) return `${prefix}.key must be a non-empty string.`;
  if (!isString(raw.packId) || !raw.packId) return `${prefix}.packId must be a non-empty string.`;
  if (!isFiniteNumber(raw.year) || !isFiniteNumber(raw.problemNumber)) {
    return `${prefix} year and problemNumber must be numbers.`;
  }
  if (!isString(raw.domainId) || !raw.domainId) return `${prefix}.domainId must be a string.`;
  if (!isString(raw.rootCause) || !VALID_ROOT_CAUSES.has(raw.rootCause)) return `${prefix}.rootCause is invalid.`;
  if (!isString(raw.trickNote)) return `${prefix}.trickNote must be a string.`;
  if (typeof raw.wasLuckyGuess !== 'boolean') return `${prefix}.wasLuckyGuess must be a boolean.`;
  if (!isString(raw.status) || !VALID_VAULT_STATUS.has(raw.status)) return `${prefix}.status is invalid.`;
  if (!isString(raw.firstLoggedAt) || !isValidIsoDate(raw.firstLoggedAt)) return `${prefix}.firstLoggedAt is invalid.`;
  if (!isString(raw.lastAttemptAt) || !isValidIsoDate(raw.lastAttemptAt)) return `${prefix}.lastAttemptAt is invalid.`;
  if (raw.nextDueDate !== null && (!isString(raw.nextDueDate) || !isValidIsoDate(raw.nextDueDate))) {
    return `${prefix}.nextDueDate must be a valid date or null.`;
  }
  if (typeof raw.taperDeferred !== 'boolean') return `${prefix}.taperDeferred must be a boolean.`;
  if (!Array.isArray(raw.attemptHistory)) return `${prefix}.attemptHistory must be an array.`;
  for (let hi = 0; hi < raw.attemptHistory.length; hi += 1) {
    const h = raw.attemptHistory[hi];
    if (!isRecord(h) || !isString(h.id) || !isString(h.date) || !isValidIsoDate(h.date)) {
      return `${prefix}.attemptHistory[${hi}] is invalid.`;
    }
    if (!isString(h.kind) || !VALID_HISTORY_KINDS.has(h.kind)) {
      return `${prefix}.attemptHistory[${hi}].kind is invalid.`;
    }
  }
  return null;
}

function validateMistake(raw: unknown, index: number): string | null {
  const prefix = `mistakes[${index}]`;
  if (!isRecord(raw)) return `${prefix} must be an object.`;
  if (!isString(raw.id) || !isString(raw.packId) || !isString(raw.domainId)) return `${prefix} missing string ids.`;
  if (!isFiniteNumber(raw.year) || !isFiniteNumber(raw.problemNumber)) return `${prefix} missing numeric identifiers.`;
  if (!isString(raw.rootCause) || !VALID_ROOT_CAUSES.has(raw.rootCause)) return `${prefix}.rootCause is invalid.`;
  if (!isString(raw.trickNote)) return `${prefix}.trickNote must be a string.`;
  if (typeof raw.wasLuckyGuess !== 'boolean') return `${prefix}.wasLuckyGuess must be a boolean.`;
  if (!isString(raw.loggedAt) || !isValidIsoDate(raw.loggedAt)) return `${prefix}.loggedAt is invalid.`;
  return null;
}

function validateActivityEntry(raw: unknown, index: number): string | null {
  const prefix = `activityLog[${index}]`;
  if (!isRecord(raw)) return `${prefix} must be an object.`;
  if (!isString(raw.id) || !raw.id) return `${prefix}.id must be a non-empty string.`;
  if (!isString(raw.date) || !isValidIsoDate(raw.date)) return `${prefix}.date must be a valid YYYY-MM-DD date.`;
  if (!isString(raw.kind) || !VALID_ACTIVITY_KINDS.has(raw.kind)) return `${prefix}.kind is invalid.`;
  return null;
}

export class JsonBackupValidator {
  validate(jsonText: string): ValidationResult<BackupPayload> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      return { ok: false, error: 'File is not valid JSON. Existing progress was not changed.' };
    }

    if (!isRecord(parsed)) {
      return { ok: false, error: 'Backup file must contain a JSON object.' };
    }
    if (parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
      return {
        ok: false,
        error: `Unsupported backup schemaVersion: expected ${BACKUP_SCHEMA_VERSION}.`,
      };
    }
    if (!isString(parsed.exportedAt) || !parsed.exportedAt) {
      return { ok: false, error: 'Missing or invalid "exportedAt" timestamp.' };
    }
    if (!isString(parsed.activePackId) || !parsed.activePackId) {
      return { ok: false, error: 'Missing or invalid "activePackId".' };
    }

    const settingsError = validateSettings(parsed.settings);
    if (settingsError) return { ok: false, error: settingsError };

    if (!Array.isArray(parsed.attempts)) return { ok: false, error: 'Missing or invalid "attempts" array.' };
    for (let i = 0; i < parsed.attempts.length; i += 1) {
      const err = validateAttempt(parsed.attempts[i], i);
      if (err) return { ok: false, error: err };
    }

    if (!Array.isArray(parsed.vault)) return { ok: false, error: 'Missing or invalid "vault" array.' };
    for (let i = 0; i < parsed.vault.length; i += 1) {
      const err = validateVaultItem(parsed.vault[i], i);
      if (err) return { ok: false, error: err };
    }

    const rawMistakes = parsed.mistakes === undefined ? [] : parsed.mistakes;
    if (!Array.isArray(rawMistakes)) return { ok: false, error: 'Invalid "mistakes" array.' };
    for (let i = 0; i < rawMistakes.length; i += 1) {
      const err = validateMistake(rawMistakes[i], i);
      if (err) return { ok: false, error: err };
    }

    if (!Array.isArray(parsed.activityLog)) {
      return { ok: false, error: 'Missing or invalid "activityLog" array.' };
    }
    for (let i = 0; i < parsed.activityLog.length; i += 1) {
      const err = validateActivityEntry(parsed.activityLog[i], i);
      if (err) return { ok: false, error: err };
    }

    return {
      ok: true,
      value: {
        ...(parsed as unknown as BackupPayload),
        mistakes: rawMistakes as BackupPayload['mistakes'],
      },
    };
  }
}
