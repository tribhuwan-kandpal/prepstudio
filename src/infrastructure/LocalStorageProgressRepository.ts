import type { IProgressRepository } from '../domain/ports/IProgressRepository';
import type { ProgressData } from '../domain/types/progress';

const PROGRESS_STORAGE_KEY = 'prepstudio:v1:progress';

export function createEmptyProgress(): ProgressData {
  return {
    attempts: [],
    vault: [],
    mistakes: [],
    activityLog: [],
  };
}

export class LocalStorageProgressRepository implements IProgressRepository {
  load(): ProgressData {
    try {
      if (typeof localStorage === 'undefined') {
        return createEmptyProgress();
      }
      const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
      if (!raw) {
        return createEmptyProgress();
      }
      const parsed = JSON.parse(raw) as Partial<ProgressData>;
      if (typeof parsed !== 'object' || parsed === null) {
        return createEmptyProgress();
      }
      return {
        attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
        vault: Array.isArray(parsed.vault) ? parsed.vault : [],
        mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
        activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
      };
    } catch {
      return createEmptyProgress();
    }
  }

  save(data: ProgressData): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(data));
  }

  clear(): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    localStorage.removeItem(PROGRESS_STORAGE_KEY);
  }
}
