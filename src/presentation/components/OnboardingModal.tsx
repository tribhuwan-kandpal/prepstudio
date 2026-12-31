import { useState } from 'react';
import { Calendar } from 'lucide-react';
import { DAY_OF_WEEK_LABELS } from '../../domain/constants/rules';
import type { DayOfWeek } from '../../domain/types/common';
import { useApp } from '../context/AppContext';

export function OnboardingModal() {
  const { view, updateSettings } = useApp();
  const [examDate, setExamDate] = useState(view.settings.examDate);
  const [confirmed, setConfirmed] = useState(view.settings.examDateConfirmed);
  const [restDays, setRestDays] = useState<DayOfWeek[]>([...view.settings.restDays]);

  if (view.settings.onboardingCompleted) {
    return null;
  }

  const toggleRestDay = (day: DayOfWeek) => {
    setRestDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b),
    );
  };

  const handleSave = () => {
    updateSettings({
      examDate,
      examDateConfirmed: confirmed,
      restDays,
      onboardingCompleted: true,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-6 space-y-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
            <Calendar className="h-3 w-3" />
            Quick Setup · {view.pack.name}
          </div>
          <h1 className="text-lg font-semibold tracking-tight">
            Set your test date and rest days
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            PrepStudio uses this to plan your daily tasks and keep the last 48 hours before the test
            light. Everything stays in this browser. No account needed.
          </p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="onboarding-exam-date"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            School {view.pack.shortName} test date (official window:{' '}
            <span className="tabular-nums-mono">{view.pack.officialWindowStart}</span> to{' '}
            <span className="tabular-nums-mono">{view.pack.officialWindowEnd}</span>)
          </label>
          <input
            id="onboarding-exam-date"
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm tabular-nums-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer pt-0.5">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500"
            />
            <span>My school confirmed this exact date</span>
          </label>
          {!confirmed && (
            <p className="text-[11px] text-amber-700 dark:text-amber-400">
              Marked provisional until you confirm it in Settings.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Preferred weekly rest days
          </span>
          <div className="grid grid-cols-7 gap-1.5">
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
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Missed days never pile onto tomorrow.
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handleSave}
            className="w-full rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 py-2.5 text-sm font-medium hover:bg-slate-800 dark:hover:bg-white transition-colors"
          >
            Start Today&apos;s Mission
          </button>
        </div>
      </div>
    </div>
  );
}
