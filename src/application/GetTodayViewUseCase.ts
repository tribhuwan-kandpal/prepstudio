import type { IClock } from '../domain/ports/IClock';
import type { IProgressRepository } from '../domain/ports/IProgressRepository';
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
    const progress = this.progressRepo.load();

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

    const activeAttempt =
      progress.attempts.find(
        (a) => a.packId === pack.id && a.status !== 'completed',
      ) ?? null;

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
      activeAttempt,
    };
  }
}
