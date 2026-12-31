import {
  POSITION_PRIORITY_HEURISTIC,
  RECENCY_MULTIPLIER,
  RECENCY_WINDOW_DAYS,
  ROOT_CAUSE_LABELS,
} from '../constants/rules';
import type { IsoDateString, PositionBandId } from '../types/common';
import type { Prescription, WeakSpotProblemRef, WeakSpotSummary } from '../types/mission';
import type { MistakeLogEntry, RootCause } from '../types/mistake';
import type { IExamPack } from '../types/pack';
import { isWithinLastNDays } from '../utils/dateUtils';

export interface AnalyzeWeakSpotsParams {
  readonly mistakes: readonly MistakeLogEntry[];
  readonly pack: IExamPack;
  readonly today: IsoDateString;
  readonly positionWeights?: Readonly<Record<PositionBandId, number>>;
}

interface WeakSpotAccumulator {
  domainId: string;
  rootCause: RootCause;
  count: number;
  luckyGuessCount: number;
  recentCount: number;
  priorityScore: number;
  refs: WeakSpotProblemRef[];
}

export const PREFLIGHT_ACCURACY_CHECKLIST = [
  'Scratch paper ready',
  'Re-read what the question asks',
] as const;

export function getPositionBand(
  questionNumber: number,
  pack: IExamPack,
): PositionBandId {
  const match = pack.positionBands.find(
    (band) =>
      questionNumber >= band.minQuestion && questionNumber <= band.maxQuestion,
  );
  return match?.id ?? 'mid';
}

function buildPrescription(
  domainId: string,
  domainName: string,
  rootCause: RootCause,
  pack: IExamPack,
): Prescription {
  if (rootCause === 'concept_gap') {
    const guide = pack.alcumusGuides.find((g) => g.domainId === domainId);
    return {
      kind: 'alcumus_guide',
      title: `Alcumus Focus: ${domainName}`,
      summary: guide
        ? `Pick ${guide.subject} in Alcumus and focus on the topic chips below.`
        : `Practice ${domainName} concepts directly in Alcumus.`,
      guide,
      externalUrl: pack.linkBuilder.getPracticePlatformUrl(),
      secondaryUrl: pack.linkBuilder.getConceptVideosUrl(),
    };
  }

  if (rootCause === 'ran_out_of_time') {
    const { speedPassYear, speedPassStartQ, speedPassEndQ, speedPassDurationMinutes } =
      pack.schedule;
    return {
      kind: 'speed_pass',
      title: `${speedPassDurationMinutes}-min Q${speedPassStartQ}–Q${speedPassEndQ} Speed Pass`,
      summary:
        'Skip hard problems fast with F (Flag for Pass 2), solve the easier ones first, then come back.',
      launchTarget: {
        year: speedPassYear,
        mode: 'speed_pass',
        startQ: speedPassStartQ,
        endQ: speedPassEndQ,
        durationMinutes: speedPassDurationMinutes,
        title: `${speedPassYear} Q${speedPassStartQ}–Q${speedPassEndQ} Speed Pass`,
      },
    };
  }

  const { accuracySprintYear, accuracySprintStartQ, accuracySprintEndQ } =
    pack.schedule;
  return {
    kind: 'accuracy_sprint',
    title: `Q${accuracySprintStartQ}–Q${accuracySprintEndQ} Accuracy Sprint`,
    summary:
      rootCause === 'misread_question'
        ? 'Check the exact unit or question before solving. Tick both boxes first.'
        : 'Check each arithmetic step carefully. Tick both boxes before starting.',
    preflightChecklist: PREFLIGHT_ACCURACY_CHECKLIST,
    launchTarget: {
      year: accuracySprintYear,
      mode: 'accuracy_sprint',
      startQ: accuracySprintStartQ,
      endQ: accuracySprintEndQ,
      durationMinutes: 15,
      title: `${accuracySprintYear} Q${accuracySprintStartQ}–Q${accuracySprintEndQ} Accuracy Sprint`,
    },
  };
}

export function analyzeWeakSpots(
  params: AnalyzeWeakSpotsParams,
): readonly WeakSpotSummary[] {
  const {
    mistakes,
    pack,
    today,
    positionWeights = POSITION_PRIORITY_HEURISTIC,
  } = params;

  const domainMap = new Map(pack.domains.map((d) => [d.id, d.name]));
  const buckets = new Map<string, WeakSpotAccumulator>();

  for (const entry of mistakes) {
    if (entry.packId !== pack.id) {
      continue;
    }
    const key = `${entry.domainId}::${entry.rootCause}`;
    const band = getPositionBand(entry.problemNumber, pack);
    const isRecent = isWithinLastNDays(
      entry.loggedAt,
      today,
      RECENCY_WINDOW_DAYS,
    );
    const weight =
      positionWeights[band] * (isRecent ? RECENCY_MULTIPLIER : 1.0);

    const existing = buckets.get(key);
    const ref: WeakSpotProblemRef = {
      year: entry.year,
      problemNumber: entry.problemNumber,
      loggedAt: entry.loggedAt,
      wasLuckyGuess: entry.wasLuckyGuess,
    };

    if (!existing) {
      buckets.set(key, {
        domainId: entry.domainId,
        rootCause: entry.rootCause,
        count: 1,
        luckyGuessCount: entry.wasLuckyGuess ? 1 : 0,
        recentCount: isRecent ? 1 : 0,
        priorityScore: weight,
        refs: [ref],
      });
    } else {
      existing.count += 1;
      existing.luckyGuessCount += entry.wasLuckyGuess ? 1 : 0;
      existing.recentCount += isRecent ? 1 : 0;
      existing.priorityScore += weight;
      existing.refs.push(ref);
    }
  }

  return Array.from(buckets.entries())
    .map(([key, acc]): WeakSpotSummary => {
      const domainName = domainMap.get(acc.domainId) ?? acc.domainId;
      const recentProblemRefs = [...acc.refs]
        .sort((a, b) => b.loggedAt.localeCompare(a.loggedAt))
        .slice(0, 5);
      return {
        key,
        domainId: acc.domainId,
        domainName,
        rootCause: acc.rootCause,
        rootCauseLabel: ROOT_CAUSE_LABELS[acc.rootCause],
        count: acc.count,
        luckyGuessCount: acc.luckyGuessCount,
        recentCount: acc.recentCount,
        priorityScore: Math.round(acc.priorityScore * 100) / 100,
        recentProblemRefs,
        prescription: buildPrescription(acc.domainId, domainName, acc.rootCause, pack),
      };
    })
    .sort((a, b) => b.priorityScore - a.priorityScore || b.count - a.count);
}
