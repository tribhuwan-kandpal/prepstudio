import type { ProgressData } from '../types/progress';

export interface IProgressRepository {
  load(): ProgressData;
  save(data: ProgressData): void;
  clear(): void;
}
