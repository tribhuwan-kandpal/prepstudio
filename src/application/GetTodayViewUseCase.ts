import type { IClock } from '../domain/ports/IClock';
import type { IProgressRepository } from '../domain/ports/IProgressRepository';
import {
  extendUnfinishedBaselineIfNeeded,
  getUnfinishedDrafts,
  pruneStaleDrafts,
} from '../domain/services/AttemptManager';
import { planToday } from '../domain/services/MissionPlanner';
import {
  buildParentSummary,
  computeMilestones,
  computeWeeklyRhythm,
} from '../domain/services/ReinforcementEngine';
import {
  getDueVaultItems,
  getPlaybookItems,
} from '../domain/services/SpacedRepetitionScheduler';
import { analyzeWeakSpots } from '../domain/services/WeakSpotAnalyzer';
import type { ExamAttempt } from '../domain/types/attempt';
import type { DailyMissionPlan, WeakSpotSummary } from '../domain/types/mission';
import type { VaultItem } from '../domain/types/mistake';
import type { IExamPack } from '../domain/types/pack';
import type {
  ParentSummary,
  ProcessMilestone,
  ProgressData,
  WeeklyRhythm,
} from '../domain/types/progress';
import type { UserSettings } from '../domain/types/settings';
import type { PackRegistry } from '../infrastructure/PackRegistry';
import type { SaveSettingsUseCase } from './SaveSettingsUseCase';

export interface TodayViewModel {
  readonly today: string;
  readonly settings: UserSettings;
  readonly pack: IExamPack;
  readonly progress: ProgressData;
  readonly missionPlan: DailyMissionPlan;
  readonly weakSpots: readonly WeakSpotSummary[];
  readonly dueVaultItems: readonly VaultItem[];
  readonly playbookItems: readonly VaultItem[];
  readonly rhythm: WeeklyRhythm;
  readonly milestones: readonly ProcessMilestone[];
  readonly parentSummary: ParentSummary;
  readonly unfinishedDrafts: readonly ExamAttempt[];
  readonly activeAttempt: ExamAttempt | null;
}

export class GetTodayViewUseCase {
  constructor(
    private readonly saveSettingsUseCase: SaveSettingsUseCase,
    private readonly progressRepo: IProgressRepository,
    private readonly packRegistry: PackRegistry,
    private readonly clock: IClock,
  ) {}

  execute(overrideRestDay = false): TodayViewModel {
    const today = this.clock.todayIso();
    const settings = this.saveSettingsUseCase.getOrDefault();
    const pack = this.packRegistry.getPack(settings.activePackId);
    const loadedProgress = this.progressRepo.load();

    // Clean orphaned v1 drafts and extend unfinished 18-Q baseline drafts to 25 Qs.
    // Completed attempts, Vault items, mistakes, and activity logs are never modified.
    const pruned = pruneStaleDrafts(loadedProgress.attempts);
    let normalizedChanged = pruned.length !== loadedProgress.attempts.length;
    const normalizedAttempts = pruned.map((attempt) => {
      const upgraded = extendUnfinishedBaselineIfNeeded(attempt, pack);
      if (upgraded !== attempt) {
        normalizedChanged = true;
      }
      return upgraded;
    });

    const progress: ProgressData = normalizedChanged
      ? { ...loadedProgress, attempts: normalizedAttempts }
      : loadedProgress;

    if (normalizedChanged) {
      this.progressRepo.save(progress);
    }

    const missionPlan = planToday({
      today,
      examDate: settings.examDate,
      pack,
      progress,
      mode: settings.dailyMode,
      restDays: settings.restDays,
      overrideRestDay,
    });

    const weakSpots = analyzeWeakSpots({
      mistakes: progress.mistakes,
      pack,
      today,
    });

    const dueVaultItems = getDueVaultItems(progress.vault, today, settings.examDate);
    const playbookItems = getPlaybookItems(progress.vault);

    const rhythm = computeWeeklyRhythm({
      activityLog: progress.activityLog,
      today,
      restDays: settings.restDays,
    });

    const milestones = computeMilestones(progress, pack);
    const parentSummary = buildParentSummary({
      progress,
      pack,
      today,
      restDays: settings.restDays,
    });

    const unfinishedDrafts = getUnfinishedDrafts(progress.attempts, pack.id);

    return {
      today,
      settings,
      pack,
      progress,
      missionPlan,
      weakSpots,
      dueVaultItems,
      playbookItems,
      rhythm,
      milestones,
      parentSummary,
      unfinishedDrafts,
      activeAttempt: unfinishedDrafts[0] ?? null,
    };
  }
}
