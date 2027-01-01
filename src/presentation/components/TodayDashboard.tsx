import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Layers,
  Play,
  Sparkles,
  Target,
} from 'lucide-react';
import { findMatchingUnfinishedDraft } from '../../domain/services/AttemptManager';
import type { MissionItem } from '../../domain/types/mission';
import { useApp } from '../context/AppContext';

export function TodayDashboard() {
  const {
    view,
    updateSettings,
    overrideRestDayForToday,
    launchExam,
    openDraft,
    openVaultTab,
    setFormulaCardOpen,
  } = useApp();

  const [preflightChecked, setPreflightChecked] = useState<Record<string, boolean>>({});
  const { missionPlan, weakSpots, rhythm, unfinishedDrafts, pack } = view;
  const topDraft = unfinishedDrafts[0] ?? null;

  const handleMissionAction = (item: MissionItem) => {
    if (item.actionType === 'launch_exam' && item.launchTarget) {
      launchExam(item.launchTarget);
    } else if (item.actionType === 'open_vault') {
      openVaultTab('due');
    } else if (item.actionType === 'open_playbook') {
      openVaultTab('playbook');
    } else if (item.actionType === 'open_formula_card') {
      setFormulaCardOpen(true);
    }
  };

  const togglePreflight = (spotKey: string, idx: number) => {
    const id = `${spotKey}-${idx}`;
    setPreflightChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Daily Mode Toggle */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-md bg-slate-200/70 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
              {missionPlan.phaseLabel}
            </span>
            {missionPlan.isTightRunway && (
              <span className="inline-flex items-center rounded-md bg-amber-100 dark:bg-amber-500/20 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300">
                Tight Runway · 2-Mock Plan
              </span>
            )}
            {missionPlan.isTaperWindow && (
              <span className="inline-flex items-center rounded-md bg-emerald-100 dark:bg-emerald-500/20 px-2 py-0.5 text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                Final 48 Hours
              </span>
            )}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Today&apos;s Mission</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {missionPlan.phaseSummary}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => updateSettings({ dailyMode: 'standard' })}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              missionPlan.mode === 'standard'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Standard · 30–45m
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ dailyMode: 'sprint' })}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              missionPlan.mode === 'sprint'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            Focused Sprint · 15–20m
          </button>
        </div>
      </section>

      {/* Active Session Resume Banner */}
      {topDraft && (
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold text-indigo-800 dark:text-indigo-300">
                {topDraft.status === 'grading'
                  ? 'Saved draft waiting to be graded'
                  : 'Test in progress · Saved locally'}
              </p>
              {!topDraft.isUntimed && topDraft.timer.status === 'paused' && (
                <span className="rounded-full bg-amber-100 dark:bg-amber-500/20 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:text-amber-300">
                  Paused
                </span>
              )}
              {unfinishedDrafts.length > 1 && (
                <span className="rounded-full bg-slate-200 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:text-slate-300">
                  +{unfinishedDrafts.length - 1} more draft
                </span>
              )}
            </div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {topDraft.title}{' '}
              <span className="tabular-nums-mono text-xs text-slate-500 dark:text-slate-400">
                ({topDraft.questions.filter((q) => q.selectedChoice !== null).length} of{' '}
                {topDraft.questions.length} answered)
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => openDraft(topDraft.id)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 text-xs font-medium transition-colors shrink-0"
          >
            <Play className="h-3.5 w-3.5" />
            {topDraft.status === 'grading' ? 'Open Grading' : 'Resume Test'}
          </button>
        </div>
      )}

      {/* Mission Cards (Max 3) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Mission Queue ({missionPlan.items.length} of 3 max)
          </h2>
          {missionPlan.totalEstimatedMinutes > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums-mono">
              <Clock className="h-3.5 w-3.5" />~{missionPlan.totalEstimatedMinutes} min total
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {missionPlan.items.map((item, idx) => {
            const matchingDraft = item.launchTarget
              ? findMatchingUnfinishedDraft(unfinishedDrafts, pack.id, item.launchTarget)
              : null;
            const draftAnswered = matchingDraft
              ? matchingDraft.questions.filter((q) => q.selectedChoice !== null).length
              : 0;
            const buttonLabel = matchingDraft
              ? matchingDraft.status === 'grading'
                ? 'Continue Grading'
                : `Resume (${draftAnswered}/${matchingDraft.questions.length} answered)`
              : item.actionLabel;
            return (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="tabular-nums-mono text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    0{idx + 1}
                  </span>
                  {item.badge && (
                    <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                      {item.badge}
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums-mono">
                  <span>~{item.estimatedMinutes} min</span>
                  {item.fallbackUrl && (
                    <a
                      href={item.fallbackUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:underline inline-flex items-center gap-0.5"
                    >
                      AoPS Hub
                      <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  )}
                </div>

                {item.actionType === 'open_external' && item.externalUrl ? (
                  <a
                    href={item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 py-2 text-xs font-medium hover:bg-slate-800 dark:hover:bg-white transition-colors"
                  >
                    {item.actionLabel}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleMissionAction(item)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 py-2 text-xs font-medium hover:bg-slate-800 dark:hover:bg-white transition-colors"
                  >
                    {buttonLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </article>
            );
          })}
        </div>

        {missionPlan.isRestDay && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={overrideRestDayForToday}
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Want to practice today anyway? Show normal tasks
            </button>
          </div>
        )}
      </section>

      {/* Weekly Rhythm Strip */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-semibold">Weekly Rhythm</h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            <span className="tabular-nums-mono font-semibold text-slate-900 dark:text-slate-100">
              {rhythm.activeDays} of {rhythm.windowDays}
            </span>{' '}
            days active · Target {rhythm.targetDays} of 7 with rest days built in.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {rhythm.days.map((d) => (
            <div key={d.date} className="flex flex-col items-center gap-1">
              <div
                title={`${d.date}${d.isRestDay ? ' (Rest day)' : ''}${d.active ? ' · Active' : ''}`}
                className={`h-7 w-7 rounded-md flex items-center justify-center text-[10px] font-medium border transition-colors ${
                  d.active
                    ? 'bg-emerald-600 border-emerald-600 text-white dark:bg-emerald-500 dark:border-emerald-500'
                    : d.isRestDay
                      ? 'bg-slate-100 border-dashed border-slate-300 text-slate-400 dark:bg-slate-800/60 dark:border-slate-700'
                      : 'bg-slate-50 border-slate-200 text-slate-400 dark:bg-slate-950 dark:border-slate-800'
                } ${d.isToday ? 'ring-2 ring-indigo-500/50' : ''}`}
              >
                {d.active ? <CheckCircle2 className="h-3.5 w-3.5" /> : d.label[0]}
              </div>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Weak Spots & Actionable Prescriptions */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-slate-500" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Top Weak Spots &amp; Prescriptions
            </h2>
          </div>
          <button
            type="button"
            onClick={() => openVaultTab('all')}
            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
          >
            <Layers className="h-3.5 w-3.5" />
            View Vault ({view.progress.vault.length})
          </button>
        </div>

        {weakSpots.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              No weak spots logged yet. Finish the untimed baseline sample or log any missed problem
              from AoPS to get targeted Alcumus Focus Guides.
            </p>
            <a
              href={pack.linkBuilder.getContestArchiveHubUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1 shrink-0"
            >
              AoPS Archive Hub
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {weakSpots.slice(0, 4).map((spot) => {
              const { prescription } = spot;
              const checklist = prescription.preflightChecklist;
              const allChecked =
                !checklist || checklist.every((_, idx) => Boolean(preflightChecked[`${spot.key}-${idx}`]));

              return (
                <div
                  key={spot.key}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {spot.domainName}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {spot.rootCauseLabel} · {spot.count} logged
                        {spot.luckyGuessCount > 0 ? ` (${spot.luckyGuessCount} guess)` : ''}
                      </p>
                    </div>
                    <span
                      title="Position-priority heuristic (Q1–Q10: 3×, Q11–Q18: 2×, Q19–Q25: 1×) × 1.5× if last 7 days"
                      className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] tabular-nums-mono font-medium text-slate-700 dark:text-slate-300"
                    >
                      Priority {spot.priorityScore}
                    </span>
                  </div>

                  <div className="rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-100 dark:border-slate-800 p-3 space-y-2">
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {prescription.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {prescription.summary}
                    </p>

                    {prescription.guide && (
                      <div className="space-y-1.5 pt-1">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Alcumus Subject:{' '}
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {prescription.guide.subject}
                          </span>
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {prescription.guide.topicChips.map((chip) => (
                            <span
                              key={chip}
                              className="rounded bg-indigo-50 dark:bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:text-indigo-300"
                            >
                              {chip}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {checklist && (
                      <div className="space-y-1.5 pt-1">
                        {checklist.map((item, idx) => (
                          <label
                            key={item}
                            className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(preflightChecked[`${spot.key}-${idx}`])}
                              onChange={() => togglePreflight(spot.key, idx)}
                              className="rounded border-slate-300 dark:border-slate-700 text-indigo-600 focus:ring-indigo-500"
                            />
                            <span>{item}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {prescription.externalUrl && (
                        <a
                          href={prescription.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-2.5 py-1.5 text-[11px] font-medium hover:bg-slate-800 dark:hover:bg-white"
                        >
                          Open Alcumus
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {prescription.secondaryUrl && (
                        <a
                          href={prescription.secondaryUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          AoPS Videos
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {prescription.launchTarget && (
                        <button
                          type="button"
                          disabled={checklist && !allChecked}
                          onClick={() => launchExam(prescription.launchTarget!)}
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                            checklist && !allChecked
                              ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                              : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white'
                          }`}
                        >
                          Start Drill
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
