import type { IProgressRepository } from '../domain/ports/IProgressRepository';
import type { ISettingsRepository } from '../domain/ports/ISettingsRepository';
import type { JsonBackupValidator } from '../infrastructure/JsonBackupValidator';
import type { PackRegistry } from '../infrastructure/PackRegistry';

export type ImportBackupResult =
  | { readonly ok: true; readonly importedAttempts: number; readonly importedVault: number }
  | { readonly ok: false; readonly error: string };

export class ImportBackupUseCase {
  constructor(
    private readonly validator: JsonBackupValidator,
    private readonly settingsRepo: ISettingsRepository,
    private readonly progressRepo: IProgressRepository,
    private readonly packRegistry: PackRegistry,
  ) {}

  execute(jsonText: string): ImportBackupResult {
    const result = this.validator.validate(jsonText);
    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    const payload = result.value;
    try {
      this.packRegistry.getPack(payload.activePackId);
    } catch {
      return {
        ok: false,
        error: `Backup references unknown exam pack "${payload.activePackId}". Existing progress was not changed.`,
      };
    }

    this.settingsRepo.save(payload.settings);
    this.progressRepo.save({
      attempts: payload.attempts,
      vault: payload.vault,
      mistakes: payload.mistakes,
      activityLog: payload.activityLog,
    });

    return {
      ok: true,
      importedAttempts: payload.attempts.length,
      importedVault: payload.vault.length,
    };
  }
}
