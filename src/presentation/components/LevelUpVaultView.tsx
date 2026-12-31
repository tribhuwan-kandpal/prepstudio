import { useState } from 'react';
import { CheckCircle2, ExternalLink, Eye, EyeOff, Plus, RotateCcw } from 'lucide-react';
import { ROOT_CAUSE_LABELS } from '../../domain/constants/rules';
import type { VaultItem } from '../../domain/types/mistake';
import { useApp, type VaultSubTab } from '../context/AppContext';

const STATUS_BADGE = {
  active: {
    label: 'Active',
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  },
  resolved_once: {
    label: 'Re-Solved Once',
    cls: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300',
  },
  conquered: {
    label: 'Conquered',
    cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
} as const;

export function LevelUpVaultView() {
  const {
    container,
    view,
    vaultSubTab,
    openVaultTab,
    openMistakeLogger,
    refresh,
  } = useApp();

  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});
  const [addOpen, setAddOpen] = useState(false);
  const [addYear, setAddYear] = useState(view.pack.schedule.baselineYear);
  const [addNum, setAddNum] = useState(1);
  const [addLucky, setAddLucky] = useState(false);

  const domainMap = new Map(view.pack.domains.map((d) => [d.id, d.name]));
  const linkBuilder = view.pack.linkBuilder;

  const handleRecord = (item: VaultItem, solvedCold: boolean) => {
    const usedHint = Boolean(revealedHints[item.key]);
    container.recordVaultAttempt.execute({
      key: item.key,
      solvedCold,
      usedHint,
    });
    setRevealedHints((prev) => ({ ...prev, [item.key]: false }));
    refresh();
  };

  const toggleHint = (key: string) => {
    setRevealedHints((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const tabs: { id: VaultSubTab; label: string; count: number }[] = [
    { id: 'due', label: 'Due to Retry', count: view.dueVaultItems.length },
    { id: 'all', label: 'All Vault Items', count: view.progress.vault.length },
    { id: 'playbook', label: 'Trick Playbook', count: view.playbookItems.length },
  ];

  const itemsToShow =
    vaultSubTab === 'due'
      ? view.dueVaultItems
      : vaultSubTab === 'playbook'
        ? view.playbookItems
        : [...view.progress.vault].sort((a, b) => b.lastAttemptAt.localeCompare(a.lastAttemptAt));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Level-Up Vault &amp; Playbook</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Missed problems come back after 3 days, and again 4 days later. Solve a problem on your
            own twice to mark it Conquered. Your trick notes stay hidden until you click to show
            them.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 py-2 text-xs font-medium hover:bg-slate-800 dark:hover:bg-white self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          Log Problem
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => openVaultTab(t.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              vaultSubTab === t.id
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {t.label}{' '}
            <span className="tabular-nums-mono opacity-75 ml-0.5">{t.count}</span>
          </button>
        ))}
      </div>

      {vaultSubTab === 'due' && view.missionPlan.isTaperWindow && (
        <div className="rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/25 px-4 py-3 text-xs text-emerald-900 dark:text-emerald-200">
          Final 48 hours before the test: no retries are due. Read your{' '}
          <button
            type="button"
            onClick={() => openVaultTab('playbook')}
            className="font-semibold underline"
          >
            Trick Playbook
          </button>{' '}
          instead.
        </div>
      )}

      {itemsToShow.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/40 p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {vaultSubTab === 'due'
              ? 'No problems due to retry right now.'
              : vaultSubTab === 'playbook'
                ? 'No tricks saved yet.'
                : 'Your Level-Up Vault is empty.'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Log any missed or lucky-guess problem from a mock or AoPS archive, and it will queue
            here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {itemsToShow.map((item) => {
            const problemUrl = linkBuilder.isAllowedYear(item.year)
              ? linkBuilder.buildProblemUrl(item.year, item.problemNumber)
              : linkBuilder.getContestArchiveHubUrl();
            const isPlaybook = vaultSubTab === 'playbook';
            const hintVisible = isPlaybook || Boolean(revealedHints[item.key]);
            const badge = STATUS_BADGE[item.status];

            return (
              <article
                key={item.key}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums-mono text-sm font-semibold">
                          {item.year} Q{item.problemNumber}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${badge.cls}`}>
                          {badge.label}
                        </span>
                        {item.taperDeferred && (
                          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] text-slate-600 dark:text-slate-300">
                            Saved for Playbook
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {domainMap.get(item.domainId) ?? item.domainId} ·{' '}
                        {ROOT_CAUSE_LABELS[item.rootCause]}
                        {item.wasLuckyGuess ? ' · Guess' : ''}
                      </p>
                    </div>

                    <a
                      href={problemUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 shrink-0"
                    >
                      AoPS
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  {/* Cold Retrieval Trick Note */}
                  {item.trickNote.trim().length > 0 && (
                    <div className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-2.5 space-y-1.5">
                      {!isPlaybook && (
                        <button
                          type="button"
                          onClick={() => toggleHint(item.key)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100"
                        >
                          {hintVisible ? (
                            <EyeOff className="h-3 w-3" />
                          ) : (
                            <Eye className="h-3 w-3" />
                          )}
                          {hintVisible ? 'Hide Hint' : 'Show My Trick (Hint)'}
                        </button>
                      )}
                      {hintVisible ? (
                        <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                          {item.trickNote}
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-400 italic">
                          Hidden so you can try it from memory first.
                        </p>
                      )}
                    </div>
                  )}

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums-mono">
                    {item.attemptHistory.length} event{item.attemptHistory.length === 1 ? '' : 's'}
                    {item.nextDueDate
                      ? ` · Next due ${item.nextDueDate}`
                      : item.status === 'conquered' && item.conqueredAt
                        ? ` · Conquered ${item.conqueredAt}`
                        : ' · Read-only in Playbook'}
                  </p>
                </div>

                {!isPlaybook && item.status !== 'conquered' && (
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => handleRecord(item, true)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white py-2 text-xs font-medium transition-colors"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Solved Without Hints
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRecord(item, false)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Needs Another Pass
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Quick Log Any Problem Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
          onClick={() => setAddOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold">Log Any Problem to Vault</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Year
                </label>
                <select
                  value={addYear}
                  onChange={(e) => setAddYear(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs tabular-nums-mono"
                >
                  {view.pack.contests.map((c) => (
                    <option key={c.year} value={c.year}>
                      {c.year}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Problem (1–25)
                </label>
                <input
                  type="number"
                  min={1}
                  max={25}
                  value={addNum}
                  onChange={(e) =>
                    setAddNum(Math.max(1, Math.min(25, Number(e.target.value) || 1)))
                  }
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs tabular-nums-mono"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={addLucky}
                onChange={(e) => setAddLucky(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Got it right, but it was a guess</span>
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddOpen(false);
                  openMistakeLogger({
                    year: addYear,
                    problemNumber: addNum,
                    wasLuckyGuess: addLucky,
                  });
                }}
                className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 py-1.5 text-xs font-medium"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
