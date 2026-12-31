import type { IClock } from '../domain/ports/IClock';
import type { IIdGenerator } from '../domain/ports/IIdGenerator';
import type { IProgressRepository } from '../domain/ports/IProgressRepository';
import type { ISettingsRepository } from '../domain/ports/ISettingsRepository';
import { recordColdAttempt } from '../domain/services/SpacedRepetitionScheduler';
import type { VaultItem } from '../domain/types/mistake';
import type { PackRegistry } from '../infrastructure/PackRegistry';

export interface RecordVaultAttemptInput {
  readonly key: string;
  readonly solvedCold: boolean;
  readonly usedHint: boolean;
}

export class RecordVaultAttemptUseCase {
  constructor(
    private readonly progressRepo: IProgressRepository,
    private readonly settingsRepo: ISettingsRepository,
    private readonly packRegistry: PackRegistry,
    private readonly clock: IClock,
    private readonly idGenerator: IIdGenerator,
  ) {}

  execute(input: RecordVaultAttemptInput): VaultItem | null {
    const progress = this.progressRepo.load();
    const existing = progress.vault.find((v) => v.key === input.key);
    if (!existing) {
      return null;
    }

    const today = this.clock.todayIso();
    const settings = this.settingsRepo.load();
    const pack = this.packRegistry.getPack(existing.packId);
    const examDate = settings?.examDate ?? pack.defaultProvisionalExamDate;

    const nextVault = recordColdAttempt({
      items: progress.vault,
      key: input.key,
      solvedCold: input.solvedCold,
      usedHint: input.usedHint,
      today,
      examDate,
      idGenerator: this.idGenerator,
    });

    this.progressRepo.save({
      ...progress,
      vault: nextVault,
      activityLog: [
        ...progress.activityLog,
        {
          id: this.idGenerator.nextId(),
          date: today,
          kind: 'vault_resolve',
          refId: input.key,
        },
      ],
    });

    return nextVault.find((v) => v.key === input.key) ?? null;
  }
}
