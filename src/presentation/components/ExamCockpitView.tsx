import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Flag,
  HelpCircle,
  Lock,
  Pause,
  Play,
  SkipForward,
  Timer,
} from 'lucide-react';
import { CHOICE_LETTERS } from '../../domain/constants/rules';
import { formatDurationMs } from '../../domain/utils/dateUtils';
import type { ExamAttempt } from '../../domain/types/attempt';
import { useApp } from '../context/AppContext';
import { useExamCockpit, type CockpitFilter } from '../hooks/useExamCockpit';
import { GradingView } from './GradingView';

function ActiveCockpit({
  attempt,
  onUpdateAttempt,
  onFinish,
}: {
  attempt: ExamAttempt;
  onUpdateAttempt: (next: ExamAttempt) => void;
  onFinish: () => void;
}) {
  const { view } = useApp();
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  const cockpit = useExamCockpit(attempt, view.pack.pacingCues, onUpdateAttempt);
  const { currentQuestion } = cockpit;

  if (attempt.status === 'grading') {
    return (
      <GradingView
        attempt={attempt}
        onUpdateAttempt={onUpdateAttempt}
        onCompleted={onFinish}
        onBackToCockpit={() =>
          onUpdateAttempt({
            ...attempt,
            status: 'in_progress',
          })
        }
      />
    );
  }

  const linkBuilder = view.pack.linkBuilder;
  const fullExamUrl = linkBuilder.isAllowedYear(attempt.year)
    ? linkBuilder.buildFullExamUrl(attempt.year)
    : linkBuilder.getContestArchiveHubUrl();

  const visibleIndices = attempt.questions
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) => {
      if (cockpit.filter === 'unanswered') return q.selectedChoice === null;
      if (cockpit.filter === 'flagged') return q.interactionState === 'flagged';
      return true;
    });

  const isStrict = attempt.mode === 'strict_mock';
  const isExpired = !attempt.isUntimed && attempt.timer.status === 'expired';
  const isPaused = !attempt.isUntimed && attempt.timer.status === 'paused';

  return (
    <div className="space-y-5">
      {/* Honest Strict Mock Mode Note */}
      {isStrict && (
        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/80 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-start gap-2">
            <Lock className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-500" />
            <span>
              <strong className="text-slate-800 dark:text-slate-200">
                Practice Note:
              </strong>{' '}
              Printing the paper or keeping AoPS open in a second tab works best. Formula Card is
              locked during Strict Timed Mock Mode.
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <a
              href={fullExamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
            >
              {attempt.year} Problems
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={linkBuilder.getContestArchiveHubUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-500 hover:underline inline-flex items-center gap-1"
            >
              Hub
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}

      {/* Top Cockpit Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base font-semibold tracking-tight">{attempt.title}</h1>
            {!isStrict && (
              <a
                href={fullExamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Open AoPS Set
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums-mono">
            <span>
              {cockpit.answeredCount}/{attempt.questions.length} answered
            </span>
            <span>{cockpit.flaggedCount} flagged</span>
            <span>{cockpit.guessCount} guess</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {!attempt.isUntimed && (
            <>
              <div
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 tabular-nums-mono text-lg font-semibold ${
                  isExpired
                    ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-300'
                    : isPaused
                      ? 'border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      : 'border-slate-200 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'
                }`}
              >
                <Timer className="h-4 w-4 text-slate-500" />
                <span>{formatDurationMs(cockpit.remainingMs)}</span>
              </div>

              <button
                type="button"
                disabled={isExpired}
                onClick={cockpit.togglePause}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  isExpired
                    ? 'border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                {isExpired ? 'Expired' : isPaused ? 'Resume' : 'Pause'}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setConfirmSubmitOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 py-2 text-xs font-medium hover:bg-slate-800 dark:hover:bg-white"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Finish &amp; Grade
          </button>
        </div>
      </div>

      {/* Calm Pacing Cue Banner */}
      {cockpit.pacingCue && (
        <div className="rounded-lg border border-indigo-200/80 dark:border-indigo-500/30 bg-indigo-50/60 dark:bg-indigo-950/25 px-3.5 py-2 text-xs text-indigo-900 dark:text-indigo-200">
          {cockpit.pacingCue}
        </div>
      )}

      {/* Main Two-Column Cockpit */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Active Question Panel */}
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  Current Problem
                </p>
                <h2 className="text-2xl font-semibold tabular-nums-mono">
                  {attempt.year} · Q{currentQuestion.number}
                </h2>
              </div>
              <a
                href={
                  linkBuilder.isAllowedYear(attempt.year)
                    ? linkBuilder.buildProblemUrl(attempt.year, currentQuestion.number)
                    : fullExamUrl
                }
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
              >
                AoPS Q{currentQuestion.number}
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            {/* Choice Buttons A-E */}
            <div className="grid grid-cols-5 gap-2">
              {CHOICE_LETTERS.map((letter) => {
                const selected = currentQuestion.selectedChoice === letter;
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => cockpit.selectChoice(letter)}
                    className={`h-14 rounded-lg border text-base font-semibold tabular-nums-mono transition-colors ${
                      selected
                        ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-400 dark:bg-indigo-500'
                        : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-500'
                    }`}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>

            {/* Flag & Guess Toggles */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={cockpit.toggleFlag}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium transition-colors ${
                  currentQuestion.interactionState === 'flagged'
                    ? 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {currentQuestion.interactionState === 'flagged'
                  ? 'Flagged (Clear F)'
                  : 'Flag for Pass 2 (F)'}
              </button>

              <button
                type="button"
                onClick={cockpit.toggleGuess}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium transition-colors ${
                  currentQuestion.confidence === 'guess'
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5" />
                {currentQuestion.confidence === 'guess' ? 'Marked Guess (G)' : 'Confident (G)'}
              </button>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={cockpit.movePrev}
                disabled={cockpit.cursorIndex === 0}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                onClick={cockpit.moveNext}
                disabled={cockpit.cursorIndex === attempt.questions.length - 1}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium disabled:opacity-40"
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="text-[10px] text-slate-500 dark:text-slate-400 text-center tabular-nums-mono">
              Keys: A–E answer · F flag · G guess · ←/→ move
              {!attempt.isUntimed ? ' · Space pause' : ''}
            </p>
          </div>
        </section>

        {/* Interactive Bubble Sheet Grid */}
        <section className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-0.5">
              {(
                [
                  { id: 'all', label: `All (${attempt.questions.length})` },
                  { id: 'unanswered', label: `Unanswered (${cockpit.unansweredCount})` },
                  { id: 'flagged', label: `Flagged (${cockpit.flaggedCount})` },
                ] as { id: CockpitFilter; label: string }[]
              ).map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => cockpit.setFilter(id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    cockpit.filter === id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={cockpit.jumpNextUnanswered}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <SkipForward className="h-3 w-3" />
                Next Unanswered
              </button>
              <button
                type="button"
                onClick={cockpit.jumpNextFlagged}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Flag className="h-3 w-3 text-amber-500" />
                Next Flagged
              </button>
            </div>
          </div>

          {visibleIndices.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No questions match the &ldquo;{cockpit.filter}&rdquo; filter.
            </p>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {visibleIndices.map(({ q, idx }) => {
                const isCurrent = idx === cockpit.cursorIndex;
                const isFlagged = q.interactionState === 'flagged';
                const isGuess = q.confidence === 'guess';
                return (
                  <button
                    key={q.number}
                    type="button"
                    onClick={() => cockpit.setCursorIndex(idx)}
                    className={`relative rounded-lg border p-2 text-left transition-colors ${
                      isCurrent
                        ? 'border-indigo-600 ring-2 ring-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/30'
                        : isFlagged
                          ? 'border-amber-400 bg-amber-50/50 dark:border-amber-500/50 dark:bg-amber-950/20'
                          : q.selectedChoice
                            ? 'border-slate-300 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60'
                            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="tabular-nums-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                        {q.number}
                      </span>
                      <span className="flex items-center gap-0.5">
                        {isFlagged && <Flag className="h-2.5 w-2.5 text-amber-500" />}
                        {isGuess && (
                          <span className="text-[9px] font-bold text-indigo-600 dark:text-indigo-400">
                            ?
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="tabular-nums-mono text-xs font-medium mt-1 text-slate-900 dark:text-slate-100">
                      {q.selectedChoice ?? '-'}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {currentQuestion.interactionState === 'flagged' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => cockpit.clearFlag(cockpit.cursorIndex)}
                className="text-[11px] font-medium text-amber-700 dark:text-amber-400 hover:underline"
              >
                Clear flag on Q{currentQuestion.number}
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Pre-Submit Completeness Check Modal */}
      {confirmSubmitOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
          onClick={() => setConfirmSubmitOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-semibold">Pre-Submit Completeness Check</h3>
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 tabular-nums-mono">
              <p>
                Answered: <strong>{cockpit.answeredCount}</strong> / {attempt.questions.length}
              </p>
              <p>
                Blank: <strong>{cockpit.unansweredCount}</strong>
                {cockpit.unansweredCount > 0 ? ' (no guessing penalty!)' : ''}
              </p>
              <p>
                Flagged: <strong>{cockpit.flaggedCount}</strong> · Guess:{' '}
                <strong>{cockpit.guessCount}</strong>
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium"
              >
                Keep Working
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSubmitOpen(false);
                  cockpit.moveToGrading();
                }}
                className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 py-1.5 text-xs font-medium"
              >
                Proceed to Grading
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ExamCockpitView() {
  const { view, activeAttempt, setActiveAttemptState, launchExam, setActiveTab } = useApp();
  const [selectedMockYear, setSelectedMockYear] = useState(view.pack.schedule.repairMockYear);

  if (activeAttempt) {
    return (
      <ActiveCockpit
        attempt={activeAttempt}
        onUpdateAttempt={(next) => setActiveAttemptState(next)}
        onFinish={() => setActiveTab('today')}
      />
    );
  }

  const { schedule } = view.pack;
  const presets = [
    {
      title: `Untimed Baseline Sample (${schedule.baselineYear} Q${schedule.baselineStartQ}–Q${schedule.baselineEndQ})`,
      desc: 'No timer. Checks which algebra and math topics you remember.',
      badge: 'Phase 1 · Untimed',
      target: {
        year: schedule.baselineYear,
        mode: 'baseline_sample' as const,
        startQ: schedule.baselineStartQ,
        endQ: schedule.baselineEndQ,
        title: `${schedule.baselineYear} Baseline Sample (Q${schedule.baselineStartQ}–Q${schedule.baselineEndQ})`,
      },
    },
    {
      title: `15-Min Pacing Sprint (${schedule.pacingSprintYear} Q${schedule.pacingSprintStartQ}–Q${schedule.pacingSprintEndQ})`,
      desc: 'Practice Q11-Q18 to get faster at deciding when to flag.',
      badge: '15 Min',
      target: {
        year: schedule.pacingSprintYear,
        mode: 'pacing_sprint' as const,
        startQ: schedule.pacingSprintStartQ,
        endQ: schedule.pacingSprintEndQ,
        durationMinutes: 15,
        title: `${schedule.pacingSprintYear} Q${schedule.pacingSprintStartQ}–Q${schedule.pacingSprintEndQ} Pacing Sprint`,
      },
    },
    {
      title: `${schedule.speedPassDurationMinutes}-Min Speed Pass (${schedule.speedPassYear} Q${schedule.speedPassStartQ}–Q${schedule.speedPassEndQ})`,
      desc: 'Practice Q1-Q10 fast using F to flag hard problems for Pass 2.',
      badge: `${schedule.speedPassDurationMinutes} Min`,
      target: {
        year: schedule.speedPassYear,
        mode: 'speed_pass' as const,
        startQ: schedule.speedPassStartQ,
        endQ: schedule.speedPassEndQ,
        durationMinutes: schedule.speedPassDurationMinutes,
        title: `${schedule.speedPassYear} Q${schedule.speedPassStartQ}–Q${schedule.speedPassEndQ} Speed Pass`,
      },
    },
    {
      title: `Q${schedule.accuracySprintStartQ}–Q${schedule.accuracySprintEndQ} Accuracy Sprint (${schedule.accuracySprintYear})`,
      desc: 'Short Q1-Q12 drill focused on careful reading and clean arithmetic.',
      badge: '15 Min',
      target: {
        year: schedule.accuracySprintYear,
        mode: 'accuracy_sprint' as const,
        startQ: schedule.accuracySprintStartQ,
        endQ: schedule.accuracySprintEndQ,
        durationMinutes: 15,
        title: `${schedule.accuracySprintYear} Q${schedule.accuracySprintStartQ}–Q${schedule.accuracySprintEndQ} Accuracy Sprint`,
      },
    },
    {
      title: `${schedule.taperWarmupCount}-Problem Confidence Warmup (${schedule.taperWarmupYear})`,
      desc: 'Easy untimed Q1-Q8 warmup for the final 48 hours.',
      badge: 'Optional',
      target: {
        year: schedule.taperWarmupYear,
        mode: 'taper_warmup' as const,
        startQ: schedule.taperWarmupStartQ,
        endQ: schedule.taperWarmupEndQ,
        count: schedule.taperWarmupCount,
        title: `${schedule.taperWarmupYear} Confidence Warmup (${schedule.taperWarmupCount} Qs)`,
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Exam Cockpit</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Pick a strict 40-minute mock or a short sprint. Formula Card locks automatically during
          Strict Timed Mock Mode.
        </p>
      </div>

      {/* Strict Full Timed Mock Launcher */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
              <Lock className="h-3 w-3" />
              Strict Timed Mock · 40 min · 25 Qs
            </span>
            <h2 className="text-base font-semibold mt-1.5">Full Timed Mock Simulation</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              2021 is excluded because no 2021 AMC 8 existed.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedMockYear}
              onChange={(e) => setSelectedMockYear(Number(e.target.value))}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm tabular-nums-mono"
            >
              {view.pack.contests.map((c) => (
                <option key={c.year} value={c.year}>
                  {c.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                launchExam({
                  year: selectedMockYear,
                  mode: 'strict_mock',
                  startQ: 1,
                  endQ: view.pack.totalQuestions,
                  durationMinutes: view.pack.defaultDurationMinutes,
                  title: `${selectedMockYear} Full Timed Mock`,
                })
              }
              className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2 text-xs font-medium hover:bg-slate-800 dark:hover:bg-white whitespace-nowrap"
            >
              Start Mock
            </button>
          </div>
        </div>
      </section>

      {/* Preset Sprints */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {presets.map((p) => (
          <div
            key={p.title}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-1.5">
              <span className="inline-block rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                {p.badge}
              </span>
              <h3 className="text-sm font-semibold">{p.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">{p.desc}</p>
            </div>
            <button
              type="button"
              onClick={() => launchExam(p.target)}
              className="self-start inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Launch
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
