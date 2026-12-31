import type { ISettingsRepository } from '../domain/ports/ISettingsRepository';
import type { UserSettings } from '../domain/types/settings';
import { isValidIsoDate } from '../domain/utils/dateUtils';
import type { PackRegistry } from '../infrastructure/PackRegistry';

export class SaveSettingsUseCase {
  constructor(
    private readonly settingsRepo: ISettingsRepository,
    private readonly packRegistry: PackRegistry,
  ) {}

  getOrDefault(): UserSettings {
    const existing = this.settingsRepo.load();
    if (existing) {
      return existing;
    }
    const defaultPack = this.packRegistry.getDefaultPack();
    return {
      activePackId: defaultPack.id,
      examDate: defaultPack.defaultProvisionalExamDate,
      examDateConfirmed: false,
      restDays: [0],
      dailyMode: 'standard',
      theme: 'light',
      onboardingCompleted: false,
    };
  }

  execute(patch: Partial<UserSettings>): UserSettings {
    const current = this.getOrDefault();
    const nextExamDate = patch.examDate ?? current.examDate;
    if (!isValidIsoDate(nextExamDate)) {
      throw new Error(`Invalid exam date: "${nextExamDate}". Expected YYYY-MM-DD.`);
    }
    const nextPackId = patch.activePackId ?? current.activePackId;
    // Ensure pack exists in registry.
    this.packRegistry.getPack(nextPackId);

    const updated: UserSettings = {
      ...current,
      ...patch,
      activePackId: nextPackId,
      examDate: nextExamDate,
      restDays: patch.restDays ? [...new Set(patch.restDays)].sort((a, b) => a - b) : current.restDays,
    };
    this.settingsRepo.save(updated);
    return updated;
  }
}
