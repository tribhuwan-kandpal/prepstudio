import { BACKUP_SCHEMA_VERSION } from '../domain/constants/rules';
import type { IClock } from '../domain/ports/IClock';
import type { IProgressRepository } from '../domain/ports/IProgressRepository';
import type { BackupPayload } from '../domain/types/progress';
import type { SaveSettingsUseCase } from './SaveSettingsUseCase';

export class ExportBackupUseCase {
  constructor(
    private readonly saveSettingsUseCase: SaveSettingsUseCase,
    private readonly progressRepo: IProgressRepository,
    private readonly clock: IClock,
  ) {}

  execute(): { filename: string; json: string; payload: BackupPayload } {
    const settings = this.saveSettingsUseCase.getOrDefault();
    const progress = this.progressRepo.load();
    const payload: BackupPayload = {
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: this.clock.nowIso(),
      activePackId: settings.activePackId,
      settings,
      attempts: progress.attempts,
      vault: progress.vault,
      mistakes: progress.mistakes,
      activityLog: progress.activityLog,
    };
    const dateSlug = this.clock.todayIso();
    return {
      filename: `prepstudio-backup-${settings.activePackId}-${dateSlug}.json`,
      json: JSON.stringify(payload, null, 2),
      payload,
    };
  }
}
