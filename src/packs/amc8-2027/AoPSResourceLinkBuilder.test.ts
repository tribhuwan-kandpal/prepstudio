import { describe, expect, it } from 'vitest';
import { AMC8_ALLOWED_YEARS, AoPSResourceLinkBuilder } from './AoPSResourceLinkBuilder';

describe('AoPSResourceLinkBuilder', () => {
  const builder = new AoPSResourceLinkBuilder();

  it('exposes the exact allowed AMC 8 years without 2021', () => {
    expect(builder.getAllowedYears()).toEqual([2018, 2019, 2020, 2022, 2023, 2024, 2025, 2026]);
    expect(builder.isAllowedYear(2021)).toBe(false);
    for (const year of AMC8_ALLOWED_YEARS) {
      expect(builder.isAllowedYear(year)).toBe(true);
    }
  });

  it('builds deterministic URLs for valid years and problems', () => {
    expect(builder.buildFullExamUrl(2024)).toBe(
      'https://artofproblemsolving.com/wiki/index.php/2024_AMC_8_Problems',
    );
    expect(builder.buildProblemUrl(2025, 1)).toBe(
      'https://artofproblemsolving.com/wiki/index.php/2025_AMC_8_Problems/Problem_1',
    );
    expect(builder.buildProblemUrl(2026, 25)).toBe(
      'https://artofproblemsolving.com/wiki/index.php/2026_AMC_8_Problems/Problem_25',
    );
    expect(builder.buildAnswerKeyUrl(2023)).toBe(
      'https://artofproblemsolving.com/wiki/index.php/2023_AMC_8_Answer_Key',
    );
    expect(builder.getContestArchiveHubUrl()).toBe(
      'https://artofproblemsolving.com/wiki/index.php/AMC_8_Problems_and_Solutions',
    );
    expect(builder.getPracticePlatformUrl()).toBe('https://artofproblemsolving.com/alcumus');
    expect(builder.getConceptVideosUrl()).toBe('https://artofproblemsolving.com/videos');
  });

  it('explicitly rejects 2021 and out-of-allowlist years', () => {
    expect(() => builder.buildFullExamUrl(2021)).toThrow(/2021/);
    expect(() => builder.buildProblemUrl(2021, 5)).toThrow(/2021/);
    expect(() => builder.buildAnswerKeyUrl(2021)).toThrow(/2021/);
    expect(() => builder.buildFullExamUrl(2017)).toThrow(/Unsupported/);
    expect(() => builder.buildFullExamUrl(2027)).toThrow(/Unsupported/);
  });

  it('validates problem number range 1..25 integers only', () => {
    expect(() => builder.buildProblemUrl(2024, 0)).toThrow(/problem number/i);
    expect(() => builder.buildProblemUrl(2024, 26)).toThrow(/problem number/i);
    expect(() => builder.buildProblemUrl(2024, 12.5)).toThrow(/problem number/i);
  });
});
