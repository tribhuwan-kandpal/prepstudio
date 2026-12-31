import {
  CompleteAttemptUseCase,
  ExportBackupUseCase,
  GetTodayViewUseCase,
  ImportBackupUseCase,
  LogMistakeUseCase,
  RecordVaultAttemptUseCase,
  SaveSettingsUseCase,
} from '../application';
import {
  CryptoIdGenerator,
  JsonBackupValidator,
  LocalStorageProgressRepository,
  LocalStorageSettingsRepository,
  PackRegistry,
  SystemClock,
} from '../infrastructure';
import { amc82027Pack } from '../packs/amc8-2027';

export interface AppContainer {
  readonly clock: SystemClock;
  readonly idGenerator: CryptoIdGenerator;
  readonly packRegistry: PackRegistry;
  readonly settingsRepo: LocalStorageSettingsRepository;
  readonly progressRepo: LocalStorageProgressRepository;
  readonly saveSettings: SaveSettingsUseCase;
  readonly completeAttempt: CompleteAttemptUseCase;
  readonly logMistake: LogMistakeUseCase;
  readonly recordVaultAttempt: RecordVaultAttemptUseCase;
  readonly getTodayView: GetTodayViewUseCase;
  readonly exportBackup: ExportBackupUseCase;
  readonly importBackup: ImportBackupUseCase;
}

export function createAppContainer(): AppContainer {
  const clock = new SystemClock();
  const idGenerator = new CryptoIdGenerator();
  const settingsRepo = new LocalStorageSettingsRepository();
  const progressRepo = new LocalStorageProgressRepository();
  const backupValidator = new JsonBackupValidator();

  const packRegistry = new PackRegistry();
  // Register exam packs here. Adding a new pack only requires a folder under src/packs/ and one line below.
  packRegistry.register(amc82027Pack, true);

  const saveSettings = new SaveSettingsUseCase(settingsRepo, packRegistry);
  const completeAttempt = new CompleteAttemptUseCase(progressRepo, clock, idGenerator);
  const logMistake = new LogMistakeUseCase(
    progressRepo,
    settingsRepo,
    packRegistry,
    clock,
    idGenerator,
  );
  const recordVaultAttempt = new RecordVaultAttemptUseCase(
    progressRepo,
    settingsRepo,
    packRegistry,
    clock,
    idGenerator,
  );
  const getTodayView = new GetTodayViewUseCase(
    saveSettings,
    progressRepo,
    packRegistry,
    clock,
  );
  const exportBackup = new ExportBackupUseCase(saveSettings, progressRepo, clock);
  const importBackup = new ImportBackupUseCase(
    backupValidator,
    settingsRepo,
    progressRepo,
    packRegistry,
  );

  return {
    clock,
    idGenerator,
    packRegistry,
    settingsRepo,
    progressRepo,
    saveSettings,
    completeAttempt,
    logMistake,
    recordVaultAttempt,
    getTodayView,
    exportBackup,
    importBackup,
  };
}
