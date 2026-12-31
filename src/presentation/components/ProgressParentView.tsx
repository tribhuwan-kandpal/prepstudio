import { useState } from 'react';
import { Award, CheckCircle2, Circle, MessageSquare, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ProgressParentView() {
  const { view } = useApp();
  const [parentView, setParentView] = useState(false);

  const completedMocks = view.progress.attempts
    .filter((a) => a.packId === view.pack.id && a.status === 'completed' && a.mode === 'strict_mock')
    .sort((a, b) => (b.completedDate ?? '').localeCompare(a.completedDate ?? ''));

  const { rhythm, milestones, parentSummary, pack } = view;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {parentView ? 'Parent View (Read-Only)' : 'Progress & Milestones'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {parentView
              ? 'Read-only summary built from real practice logs.'
              : 'Track steady weekly rhythm, personal targets, and real process milestones.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setParentView((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors self-start sm:self-auto ${
            parentView
              ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="h-3.5 w-3.5" />
          {parentView ? 'Back to Student View' : 'Read-Only Parent View'}
        </button>
      </div>

      {parentView ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Effort Rhythm (7 days)</p>
              <p className="text-2xl font-semibold tabular-nums-mono mt-1">
                {parentSummary.rhythm.activeDays}/{parentSummary.rhythm.windowDays} days
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Target: {parentSummary.rhythm.targetDays} of 7 with rest days included
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Vault Problems Conquered</p>
              <p className="text-2xl font-semibold tabular-nums-mono text-emerald-600 dark:text-emerald-400 mt-1">
                {parentSummary.conqueredCount}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {parentSummary.activeVaultCount} currently queued
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Full Timed Mocks</p>
              <p className="text-2xl font-semibold tabular-nums-mono mt-1">
                {parentSummary.totalMockCount}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {parentSummary.latestMockScore
                  ? `Latest: ${parentSummary.latestMockScore.score}/${parentSummary.latestMockScore.maxScore}`
                  : 'No full mock completed yet'}
              </p>
            </div>
          </div>

          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-sm font-semibold">2 Factual Conversation Starters</h2>
            </div>
            <ul className="space-y-2.5">
              {parentSummary.conversationStarters.map((line, i) => (
                <li
                  key={i}
                  className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 text-sm text-slate-700 dark:text-slate-200"
                >
                  &ldquo;{line}&rdquo;
                </li>
              ))}
            </ul>
          </section>

          {parentSummary.conqueredByDomain.length > 0 && (
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <h2 className="text-sm font-semibold">Conquered Weak Spots by Domain</h2>
              <div className="flex flex-wrap gap-2">
                {parentSummary.conqueredByDomain.map((entry) => (
                  <span
                    key={entry.domainName}
                    className="rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-3 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-300"
                  >
                    {entry.domainName}: {entry.count}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Personal Benchmarks */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {pack.benchmarks.map((b) => (
              <div
                key={b.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                    {b.label}
                  </span>
                  <span className="tabular-nums-mono text-lg font-semibold">
                    {b.scoreThreshold}+ / {pack.totalQuestions}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{b.description}</p>
              </div>
            ))}
          </section>

          {/* Mock History */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Completed Full Timed Mocks ({completedMocks.length})
              </h2>
              <span className="text-[11px] text-slate-500 tabular-nums-mono">
                Rhythm: {rhythm.activeDays}/{rhythm.windowDays} days
              </span>
            </div>

            {completedMocks.length === 0 ? (
              <p className="p-5 text-xs text-slate-500 dark:text-slate-400">
                No full timed mocks completed yet. Start with the untimed baseline sample on the
                Today tab.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {completedMocks.map((m) => (
                  <div
                    key={m.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">{m.title}</p>
                      <p className="text-[11px] text-slate-500 tabular-nums-mono">
                        {m.completedDate ?? '-'}
                        {m.zeroBlanks ? ' · Zero blanks' : ''}
                        {m.usedTwoPassFlagging ? ' · Two-pass flagged' : ''}
                      </p>
                    </div>
                    <span className="tabular-nums-mono text-base font-semibold">
                      {m.score ?? 0}/{m.maxScore ?? pack.totalQuestions}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Process Milestones */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-slate-500" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Process Milestones
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {milestones.map((ms) => (
                <div
                  key={ms.id}
                  className={`rounded-xl border p-3.5 flex items-start gap-3 ${
                    ms.achieved
                      ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-950/15'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                  }`}
                >
                  {ms.achieved ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-slate-300 dark:text-slate-600 mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {ms.title}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                      {ms.description}
                    </p>
                    {ms.evidence && (
                      <p className="text-[10px] font-medium tabular-nums-mono text-emerald-700 dark:text-emerald-300 mt-1">
                        {ms.evidence}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
