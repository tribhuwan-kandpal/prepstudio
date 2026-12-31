import { useRef, useState } from 'react';
import { Download, HardDrive, Moon, Sun, Upload } from 'lucide-react';
import { DAY_OF_WEEK_LABELS } from '../../domain/constants/rules';
import type { DayOfWeek } from '../../domain/types/common';
import { useApp } from '../context/AppContext';

export function SettingsBackupView() {
  const { container, view, updateSettings, refresh } = useApp();
  const [examDate, setExamDate] = useState(view.settings.examDate);
  const [confirmed, setConfirmed] = useState(view.settings.examDateConfirmed);
  const [restDays, setRestDays] = useState<DayOfWeek[]>([...view.settings.restDays]);
  const [savedNotice, setSavedNotice] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const toggleRestDay = (day: DayOfWeek) => {
    setRestDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b),
    );
    setSavedNotice(false);
  };

  const handleSaveSchedule = () => {
    updateSettings({
      examDate,
      examDateConfirmed: confirmed,
      restDays,
      onboardingCompleted: true,
    });
    setSavedNotice(true);
  };

  const handleExport = () => {
    const { filename, json } = container.exportBackup.execute();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setBackupMessage({ kind: 'ok', text: `Exported local backup: ${filename}` });
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = container.importBackup.execute(text);
      if (!result.ok) {
        setBackupMessage({ kind: 'error', text: result.error });
      } else {
        refresh();
        setBackupMessage({
          kind: 'ok',
          text: `Backup restored (${result.importedAttempts} attempts, ${result.importedVault} vault items).`,
        });
      }
    } catch {
      setBackupMessage({
        kind: 'error',
        text: 'Could not read the selected file. Existing progress was not changed.',
      });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Settings &amp; Local Backup</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          All data stays in this browser&apos;s localStorage. No accounts or remote sync.
        </p>
      </div>

      {/* Exam Date & Rest Days */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <h2 className="text-sm font-semibold">Contest Date &amp; Rest Days</h2>
        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            {view.pack.name} test date (official window:{' '}
            <span className="tabular-nums-mono">{view.pack.officialWindowStart}</span> –{' '}
            <span className="tabular-nums-mono">{view.pack.officialWindowEnd}</span>)
          </label>
          <input
            type="date"
            value={examDate}
            onChange={(e) => {
              setExamDate(e.target.value);
              setSavedNotice(false);
            }}
            className="w-full max-w-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm tabular-nums-mono"
          />
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => {
                setConfirmed(e.target.checked);
                setSavedNotice(false);
              }}
              className="rounded border-slate-300"
            />
            <span>Confirmed by school</span>
          </label>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Weekly rest days
          </span>
          <div className="grid grid-cols-7 gap-1.5 max-w-md">
            {DAY_OF_WEEK_LABELS.map((label, idx) => {
              const day = idx as DayOfWeek;
              const selected = restDays.includes(day);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => toggleRestDay(day)}
                  className={`rounded-md py-1.5 text-xs font-medium border transition-colors ${
                    selected
                      ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleSaveSchedule}
            className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2 text-xs font-medium hover:bg-slate-800 dark:hover:bg-white"
          >
            Save Changes
          </button>
          {savedNotice && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              Saved.
            </span>
          )}
        </div>
      </section>

      {/* Theme */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold">Appearance</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Switch between Light and Dark theme.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            updateSettings({
              theme: view.settings.theme === 'dark' ? 'light' : 'dark',
            })
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          {view.settings.theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5" />
              Switch to Light
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" />
              Switch to Dark
            </>
          )}
        </button>
      </section>

      {/* Manual JSON Backup */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold">Manual JSON Backup (Local Transfer)</h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            This saves a local backup file you can copy to another device. It does not auto-sync to the cloud. Exports use{' '}
            <code className="font-mono text-[11px]">schemaVersion: 1</code>. Malformed files are
            rejected before touching your existing data.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2 text-xs font-medium hover:bg-slate-800 dark:hover:bg-white"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON Backup
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5" />
            Import JSON Backup
          </button>
        </div>

        {backupMessage && (
          <p
            className={`text-xs font-medium ${
              backupMessage.kind === 'ok'
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {backupMessage.text}
          </p>
        )}
      </section>
    </div>
  );
}
