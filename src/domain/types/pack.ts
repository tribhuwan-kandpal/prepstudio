import type { IsoDateString, PositionBandId } from './common';
import type { IResourceLinkBuilder } from '../ports/IResourceLinkBuilder';

export interface DomainDefinition {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly description: string;
}

export interface AlcumusFocusGuide {
  readonly domainId: string;
  readonly subject: string;
  readonly topicChips: readonly string[];
  readonly tip: string;
}

export interface FormulaCardItem {
  readonly label: string;
  readonly content: string;
}

export interface FormulaCardSection {
  readonly id: string;
  readonly title: string;
  readonly items: readonly FormulaCardItem[];
}

export interface ContestMetadata {
  readonly year: number;
  readonly label: string;
  readonly totalQuestions: number;
  readonly durationMinutes: number;
  readonly notes?: string;
}

export interface PositionBandRule {
  readonly id: PositionBandId;
  readonly label: string;
  readonly minQuestion: number;
  readonly maxQuestion: number;
}

export interface PacingCueRule {
  readonly id: string;
  readonly elapsedMinutes: number;
  readonly message: string;
}

export interface TargetBenchmark {
  readonly id: string;
  readonly label: string;
  readonly scoreThreshold: number;
  readonly description: string;
}

export interface PackScheduleConfig {
  readonly baselineYear: number;
  readonly baselineStartQ: number;
  readonly baselineEndQ: number;
  readonly repairMockYear: number;
  readonly precisionMockYear: number;
  readonly dressRehearsalMockYear: number;
  readonly tightRunwayMockYears: readonly number[];
  readonly pacingSprintYear: number;
  readonly pacingSprintStartQ: number;
  readonly pacingSprintEndQ: number;
  readonly taperWarmupYear: number;
  readonly taperWarmupStartQ: number;
  readonly taperWarmupEndQ: number;
  readonly taperWarmupCount: number;
  readonly accuracySprintYear: number;
  readonly accuracySprintStartQ: number;
  readonly accuracySprintEndQ: number;
  readonly speedPassYear: number;
  readonly speedPassStartQ: number;
  readonly speedPassEndQ: number;
  readonly speedPassDurationMinutes: number;
}

export interface IExamPack {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly examYear: number;
  readonly officialWindowStart: IsoDateString;
  readonly officialWindowEnd: IsoDateString;
  readonly defaultProvisionalExamDate: IsoDateString;
  readonly totalQuestions: number;
  readonly defaultDurationMinutes: number;
  readonly domains: readonly DomainDefinition[];
  readonly alcumusGuides: readonly AlcumusFocusGuide[];
  readonly formulaCard: readonly FormulaCardSection[];
  readonly contests: readonly ContestMetadata[];
  readonly positionBands: readonly PositionBandRule[];
  readonly pacingCues: readonly PacingCueRule[];
  readonly benchmarks: readonly TargetBenchmark[];
  readonly schedule: PackScheduleConfig;
  readonly linkBuilder: IResourceLinkBuilder;
}
