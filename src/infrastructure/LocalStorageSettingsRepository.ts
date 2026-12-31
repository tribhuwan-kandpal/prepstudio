import type { ISettingsRepository } from '../domain/ports/ISettingsRepository';
import type { UserSettings } from '../domain/types/settings';

const SETTINGS_STORAGE_KEY = 'prepstudio:v1:settings';

export class LocalStorageSettingsRepository implements ISettingsRepository {
  load(): UserSettings | null {
    try {
      if (typeof localStorage === 'undefined') {
        return null;
      }
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== 'object' || parsed === null) {
        return null;
      }
      return parsed as UserSettings;
    } catch {
      return null;
    }
  }

  save(settings: UserSettings): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  }
}
