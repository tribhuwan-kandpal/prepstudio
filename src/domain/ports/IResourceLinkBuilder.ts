export interface IResourceLinkBuilder {
  getAllowedYears(): readonly number[];
  isAllowedYear(year: number): boolean;
  buildFullExamUrl(year: number): string;
  buildProblemUrl(year: number, problemNumber: number): string;
  buildAnswerKeyUrl(year: number): string;
  getContestArchiveHubUrl(): string;
  getPracticePlatformUrl(): string;
  getConceptVideosUrl(): string;
}
