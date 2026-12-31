import type { IClock } from '../domain/ports/IClock';
import type { IIdGenerator } from '../domain/ports/IIdGenerator';
import type { IProgressRepository } from '../domain/ports/IProgressRepository';
import type { ISettingsRepository } from '../domain/ports/ISettingsRepository';
import { upsertVaultItem } from '../domain/services/SpacedRepetitionScheduler';
import type { MistakeLogEntry, RootCause, VaultItem } from '../domain/types/mistake';
import type { PackRegistry } from '../infrastructure/PackRegistry';

export interface LogMistakeInput {
  readonly packId: string;
  readonly year: number;
  readonly problemNumber: number;
  readonly domainId: string;
  readonly rootCause: RootCause;
  readonly trickNote: string;
  readonly subTopic?: string;
  readonly wasLuckyGuess: boolean;
  readonly attemptId?: string;
}

export interface LogMistakeResult {
  readonly mistake: MistakeLogEntry;
  readonly vaultItem: VaultItem;
}

export class LogMistakeUseCase {
  constructor(
    private readonly progressRepo: IProgressRepository,
    private readonly settingsRepo: ISettingsRepository,
    private readonly packRegistry: PackRegistry,
    private readonly clock: IClock,
    private readonly idGenerator: IIdGenerator,
  ) {}

  execute(input: LogMistakeInput): LogMistakeResult {
    const progress = this.progressRepo.load();
    const today = this.clock.todayIso();
    const settings = this.settingsRepo.load();
    const pack = this.packRegistry.getPack(input.packId);
    const examDate = settings?.examDate ?? pack.defaultProvisionalExamDate;

    const mistake: MistakeLogEntry = {
      id: this.idGenerator.nextId(),
      packId: input.packId,
      year: input.year,
      problemNumber: input.problemNumber,
      domainId: input.domainId,
      rootCause: input.rootCause,
      trickNote: input.trickNote.trim(),
      subTopic: input.subTopic?.trim() || undefined,
      wasLuckyGuess: input.wasLuckyGuess,
      loggedAt: today,
      attemptId: input.attemptId,
    };

    const nextVault = upsertVaultItem({
      items: progress.vault,
      input: {
        packId: input.packId,
        year: input.year,
        problemNumber: input.problemNumber,
        domainId: input.domainId,
        rootCause: input.rootCause,
        trickNote: input.trickNote,
        subTopic: input.subTopic,
        wasLuckyGuess: input.wasLuckyGuess,
      },
      today,
      examDate,
      idGenerator: this.idGenerator,
    });

    const nextAttempts = input.attemptId
      ? progress.attempts.map((a) => {
          if (a.id !== input.attemptId) return a;
          return {
            ...a,
            questions: a.questions.map((q) =>
              q.number === input.problemNumber ? { ...q, loggedToVault: true } : q,
            ),
          };
        })
      : progress.attempts;

    this.progressRepo.save({
      ...progress,
      attempts: nextAttempts,
      vault: nextVault,
      mistakes: [...progress.mistakes, mistake],
      activityLog: [
        ...progress.activityLog,
        {
          id: this.idGenerator.nextId(),
          date: today,
          kind: 'mistake_logged',
          refId: mistake.id,
        },
      ],
    });

    const vaultItem = nextVault.find(
      (v) =>
        v.packId === input.packId &&
        v.year === input.year &&
        v.problemNumber === input.problemNumber,
    )!;

    return { mistake, vaultItem };
  }
}
