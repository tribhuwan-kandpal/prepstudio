import type { UserSettings } from '../types/settings';

export interface ISettingsRepository {
  load(): UserSettings | null;
  save(settings: UserSettings): void;
}
