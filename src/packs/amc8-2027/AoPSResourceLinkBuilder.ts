import type { IResourceLinkBuilder } from '../../domain/ports/IResourceLinkBuilder';

export const AMC8_ALLOWED_YEARS = [
  2018, 2019, 2020, 2022, 2023, 2024, 2025, 2026,
] as const;

const ALLOWED_YEAR_SET = new Set<number>(AMC8_ALLOWED_YEARS);

const AOPS_WIKI_BASE = 'https://artofproblemsolving.com/wiki/index.php';
const AOPS_ARCHIVE_HUB = `${AOPS_WIKI_BASE}/AMC_8_Problems_and_Solutions`;
const AOPS_ALCUMUS_URL = 'https://artofproblemsolving.com/alcumus';
const AOPS_VIDEOS_URL = 'https://artofproblemsolving.com/videos';

function assertValidYear(year: number): void {
  if (year === 2021) {
    throw new RangeError(
      '2021 AMC 8 did not exist; valid contest years are 2018–2020 and 2022–2026.',
    );
  }
  if (!Number.isInteger(year) || !ALLOWED_YEAR_SET.has(year)) {
    throw new RangeError(
      `Unsupported AMC 8 contest year: ${year}. Allowed years: ${AMC8_ALLOWED_YEARS.join(', ')}.`,
    );
  }
}

function assertValidProblemNumber(problemNumber: number): void {
  if (!Number.isInteger(problemNumber) || problemNumber < 1 || problemNumber > 25) {
    throw new RangeError(
      `Invalid AMC 8 problem number: ${problemNumber}. Expected an integer from 1 to 25.`,
    );
  }
}

export class AoPSResourceLinkBuilder implements IResourceLinkBuilder {
  getAllowedYears(): readonly number[] {
    return AMC8_ALLOWED_YEARS;
  }

  isAllowedYear(year: number): boolean {
    return Number.isInteger(year) && ALLOWED_YEAR_SET.has(year);
  }

  buildFullExamUrl(year: number): string {
    assertValidYear(year);
    return `${AOPS_WIKI_BASE}/${year}_AMC_8_Problems`;
  }

  buildProblemUrl(year: number, problemNumber: number): string {
    assertValidYear(year);
    assertValidProblemNumber(problemNumber);
    return `${AOPS_WIKI_BASE}/${year}_AMC_8_Problems/Problem_${problemNumber}`;
  }

  buildAnswerKeyUrl(year: number): string {
    assertValidYear(year);
    return `${AOPS_WIKI_BASE}/${year}_AMC_8_Answer_Key`;
  }

  getContestArchiveHubUrl(): string {
    return AOPS_ARCHIVE_HUB;
  }

  getPracticePlatformUrl(): string {
    return AOPS_ALCUMUS_URL;
  }

  getConceptVideosUrl(): string {
    return AOPS_VIDEOS_URL;
  }
}
