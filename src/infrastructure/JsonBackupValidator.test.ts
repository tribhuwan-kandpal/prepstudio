import { describe, expect, it } from 'vitest';
import { ImportBackupUseCase } from '../application/ImportBackupUseCase';
import type { IProgressRepository } from '../domain/ports/IProgressRepository';
import type { ISettingsRepository } from '../domain/ports/ISettingsRepository';
import type { BackupPayload, ProgressData } from '../domain/types/progress';
import type { UserSettings } from '../domain/types/settings';
import { amc82027Pack } from '../packs/amc8-2027';
import { JsonBackupValidator } from './JsonBackupValidator';
import { PackRegistry } from './PackRegistry';

function makeValidPayload(): BackupPayload {
  return {
    schemaVersion: 1,
    exportedAt: '2027-01-10T10:00:00.000Z',
    activePackId: amc82027Pack.id,
    settings: {
      activePackId: amc82027Pack.id,
      examDate: '2027-01-22',
      examDateConfirmed: true,
      restDays: [0],
      dailyMode: 'standard',
      theme: 'light',
      onboardingCompleted: true,
    },
    attempts: [],
    vault: [
      {
        key: 'amc8-2027:2024:10',
        packId: amc82027Pack.id,
        year: 2024,
        problemNumber: 10,
        domainId: 'geometry',
        rootCause: 'concept_gap',
        trickNote: 'Look for 3-4-5.',
        wasLuckyGuess: false,
        status: 'active',
        firstLoggedAt: '2027-01-08',
        lastAttemptAt: '2027-01-08',
        nextDueDate: '2027-01-11',
        taperDeferred: false,
        attemptHistory: [{ id: 'h1', date: '2027-01-08', kind: 'logged' }],
      },
    ],
    mistakes: [],
    activityLog: [{ id: 'a1', date: '2027-01-08', kind: 'mistake_logged' }],
  };
}

describe('JsonBackupValidator & ImportBackupUseCase', () => {
  it('accepts a valid schemaVersion 1 backup payload', () => {
    const validator = new JsonBackupValidator();
    const res = validator.validate(JSON.stringify(makeValidPayload()));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.vault).toHaveLength(1);
    }
  });

  it('rejects malformed JSON and wrong schemaVersion', () => {
    const validator = new JsonBackupValidator();
    expect(validator.validate('{broken json').ok).toBe(false);

    const wrongVersion = { ...makeValidPayload(), schemaVersion: 2 };
    expect(validator.validate(JSON.stringify(wrongVersion)).ok).toBe(false);

    const badDate = {
      ...makeValidPayload(),
      settings: { ...makeValidPayload().settings, examDate: 'not-a-date' },
    };
    expect(validator.validate(JSON.stringify(badDate)).ok).toBe(false);
  });

  it('leaves existing repository state untouched when importing malformed file', () => {
    const originalSettings: UserSettings = makeValidPayload().settings;
    const originalProgress: ProgressData = {
      attempts: [],
      vault: makeValidPayload().vault,
      mistakes: [],
      activityLog: [{ id: 'keep-me', date: '2027-01-09', kind: 'mistake_logged' }],
    };

    let savedSettings = originalSettings;
    let savedProgress = originalProgress;

    const settingsRepo: ISettingsRepository = {
      load: () => savedSettings,
      save: (s) => {
        savedSettings = s;
      },
    };
    const progressRepo: IProgressRepository = {
      load: () => savedProgress,
      save: (p) => {
        savedProgress = p;
      },
      clear: () => {
        savedProgress = { attempts: [], vault: [], mistakes: [], activityLog: [] };
      },
    };

    const registry = new PackRegistry();
    registry.register(amc82027Pack, true);

    const useCase = new ImportBackupUseCase(
      new JsonBackupValidator(),
      settingsRepo,
      progressRepo,
      registry,
    );

    const badResult = useCase.execute('{"schemaVersion": 99}');
    expect(badResult.ok).toBe(false);
    expect(savedProgress.activityLog[0].id).toBe('keep-me');
    expect(savedSettings.examDate).toBe('2027-01-22');
  });
});
