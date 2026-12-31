import type { IExamPack } from '../../domain/types/pack';
import { AMC8_ALCUMUS_GUIDES } from './alcumusGuides';
import { AoPSResourceLinkBuilder } from './AoPSResourceLinkBuilder';
import { AMC8_DOMAINS } from './domains';
import { AMC8_FORMULA_CARD } from './formulaCard';
import {
  AMC8_BENCHMARKS,
  AMC8_CONTESTS,
  AMC8_PACING_CUES,
  AMC8_POSITION_BANDS,
  AMC8_SCHEDULE,
} from './schedule';

export const AMC8_2027_PACK_ID = 'amc8-2027';

export const amc82027Pack: IExamPack = {
  id: AMC8_2027_PACK_ID,
  name: 'AMC 8 2027',
  shortName: 'AMC 8',
  examYear: 2027,
  officialWindowStart: '2027-01-21',
  officialWindowEnd: '2027-01-27',
  defaultProvisionalExamDate: '2027-01-22',
  totalQuestions: 25,
  defaultDurationMinutes: 40,
  domains: AMC8_DOMAINS,
  alcumusGuides: AMC8_ALCUMUS_GUIDES,
  formulaCard: AMC8_FORMULA_CARD,
  contests: AMC8_CONTESTS,
  positionBands: AMC8_POSITION_BANDS,
  pacingCues: AMC8_PACING_CUES,
  benchmarks: AMC8_BENCHMARKS,
  schedule: AMC8_SCHEDULE,
  linkBuilder: new AoPSResourceLinkBuilder(),
};

export { AoPSResourceLinkBuilder, AMC8_ALLOWED_YEARS } from './AoPSResourceLinkBuilder';
