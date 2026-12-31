import { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight, ExternalLink, X } from 'lucide-react';
import { ROOT_CAUSE_LABELS } from '../../domain/constants/rules';
import type { RootCause } from '../../domain/types/mistake';
import { useApp } from '../context/AppContext';

const ROOT_CAUSE_ORDER: readonly RootCause[] = [
  'concept_gap',
  'careless_arithmetic',
  'misread_question',
  'ran_out_of_time',
];

export function MistakeLoggerDrawer() {
  const { container, view, mistakeModalTarget, closeMistakeLogger, refresh } = useApp();
  const [domainId, setDomainId] = useState<string>('');
  const [rootCause, setRootCause] = useState<RootCause | ''>('');
  const [trickNote, setTrickNote] = useState('');
  const [subTopic, setSubTopic] = useState('');
  const [showTrickField, setShowTrickField] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mistakeModalTarget) {
      setDomainId('');
      setRootCause('');
      setTrickNote('');
      setSubTopic('');
      setShowTrickField(true);
      setError(null);
    }
  }, [mistakeModalTarget]);

  if (!mistakeModalTarget) {
    return null;
  }

  const collapseTrickByDefault =
    rootCause === 'careless_arithmetic' || rootCause === 'ran_out_of_time';

  const handleRootCauseSelect = (next: RootCause) => {
    setRootCause(next);
    if (next === 'careless_arithmetic' || next === 'ran_out_of_time') {
      setShowTrickField(false);
    } else {
      setShowTrickField(true);
    }
  };

  let solutionUrl: string | null = null;
  try {
    solutionUrl = view.pack.linkBuilder.buildProblemUrl(
      mistakeModalTarget.year,
      mistakeModalTarget.problemNumber,
    );
  } catch {
    solutionUrl = view.pack.linkBuilder.getContestArchiveHubUrl();
  }

  const handleSave = () => {
    if (!domainId || !rootCause) {
      setError('Pick one Domain and one Root Cause to log it.');
      return;
    }
    container.logMistake.execute({
      packId: view.pack.id,
      year: mistakeModalTarget.year,
      problemNumber: mistakeModalTarget.problemNumber,
      domainId,
      rootCause,
      trickNote,
      subTopic: subTopic || undefined,
      wasLuckyGuess: mistakeModalTarget.wasLuckyGuess,
      attemptId: mistakeModalTarget.attemptId,
    });
    refresh();
    closeMistakeLogger();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
      onClick={closeMistakeLogger}
    >
      <div
        className="w-full max-w-lg rounded-t-xl sm:rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="tabular-nums-mono text-sm font-semibold">
                {mistakeModalTarget.year} Q{mistakeModalTarget.problemNumber}
              </span>
              {mistakeModalTarget.wasLuckyGuess && (
                <span className="rounded-full bg-amber-100 dark:bg-amber-500/20 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:text-amber-300">
                  Correct + Guess
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Quick log. Adds this problem to your Vault so you can try it again on your own in 3
              days.
            </p>
          </div>
          <button
            type="button"
            onClick={closeMistakeLogger}
            aria-label="Close mistake logger"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {solutionUrl && (
          <a
            href={solutionUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Open AoPS Solution ({mistakeModalTarget.year} Q{mistakeModalTarget.problemNumber})
            <ExternalLink className="h-3 w-3" />
          </a>
        )}

        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
            1. Domain <span className="text-rose-500">*</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {view.pack.domains.map((d) => {
              const active = domainId === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    setDomainId(d.id);
                    setError(null);
                  }}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium border transition-colors ${
                    active
                      ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-slate-300'
                  }`}
                >
                  {d.shortName}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
            2. Root Cause <span className="text-rose-500">*</span>
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {ROOT_CAUSE_ORDER.map((cause) => {
              const active = rootCause === cause;
              return (
                <button
                  key={cause}
                  type="button"
                  onClick={() => {
                    handleRootCauseSelect(cause);
                    setError(null);
                  }}
                  className={`rounded-md px-2.5 py-2 text-xs font-medium border text-left transition-colors ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-slate-300'
                  }`}
                >
                  {ROOT_CAUSE_LABELS[cause]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
          {collapseTrickByDefault && !showTrickField ? (
            <button
              type="button"
              onClick={() => setShowTrickField(true)}
              className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <ChevronRight className="h-3.5 w-3.5" />
              Add optional 1-line &ldquo;The Trick&rdquo; note (skipped by default for this cause)
            </button>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="trick-note-input"
                  className="text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  3. &ldquo;The Trick&rdquo; (optional 1-line takeaway)
                </label>
                {collapseTrickByDefault && (
                  <button
                    type="button"
                    onClick={() => setShowTrickField(false)}
                    className="inline-flex items-center gap-0.5 text-[11px] text-slate-500 hover:text-slate-700"
                  >
                    <ChevronDown className="h-3 w-3" />
                    Hide
                  </button>
                )}
              </div>
              <input
                id="trick-note-input"
                type="text"
                value={trickNote}
                onChange={(e) => setTrickNote(e.target.value)}
                placeholder="e.g., Count total minus bad cases instead of listing every case."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="text"
                value={subTopic}
                onChange={(e) => setSubTopic(e.target.value)}
                placeholder="Optional sub-topic tag (metadata only, e.g., complementary counting)"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-1.5 text-[11px] focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}
        </div>

        {error && (
          <p className="text-xs text-rose-600 dark:text-rose-400">{error}</p>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={closeMistakeLogger}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-xs font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white"
          >
            Save to Vault
          </button>
        </div>
      </div>
    </div>
  );
}
