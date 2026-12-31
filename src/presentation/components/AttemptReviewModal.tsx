import { CheckCircle2, ExternalLink, Lock, X } from 'lucide-react';
import type { ExamAttempt } from '../../domain/types/attempt';
import { useApp } from '../context/AppContext';

const MODE_LABELS: Record<ExamAttempt['mode'], string> = {
  strict_mock: 'Full Timed Mock',
  baseline_sample: 'Baseline Sample',
  pacing_sprint: 'Pacing Sprint',
  speed_pass: 'Speed Pass',
  accuracy_sprint: 'Accuracy Sprint',
  taper_warmup: 'Confidence Warmup',
  free_practice: 'Practice Set',
};

interface AttemptReviewModalProps {
  readonly attempt: ExamAttempt | null;
  readonly onClose: () => void;
}

export function AttemptReviewModal({ attempt, onClose }: AttemptReviewModalProps) {
  const { view, openMistakeLogger, launchExam } = useApp();

  if (!attempt) {
    return null;
  }

  const liveAttempt =
    view.progress.attempts.find((a) => a.id === attempt.id) ?? attempt;
  const linkBuilder = view.pack.linkBuilder;
  const answerKeyUrl = linkBuilder.isAllowedYear(liveAttempt.year)
    ? linkBuilder.buildAnswerKeyUrl(liveAttempt.year)
    : linkBuilder.getContestArchiveHubUrl();

  const correctCount = liveAttempt.questions.filter((q) => q.outcome === 'correct').length;
  const incorrectCount = liveAttempt.questions.filter((q) => q.outcome === 'incorrect').length;
  const blankCount = liveAttempt.questions.filter((q) => q.outcome === 'blank').length;
  const pauseCount = liveAttempt.timer.pauseCount ?? 0;

  const maxQuestionNum = Math.max(0, ...liveAttempt.questions.map((q) => q.number));
  const remainingStartQ = maxQuestionNum + 1;
  const remainingCount = view.pack.totalQuestions - maxQuestionNum;
  const hasRemainingDone =
    remainingCount > 0 &&
    view.progress.attempts.some(
      (a) =>
        a.packId === liveAttempt.packId &&
        a.year === liveAttempt.year &&
        a.status === 'completed' &&
        a.questionNumbers.includes(remainingStartQ) &&
        a.questionNumbers.includes(view.pack.totalQuestions),
    );
  const canTryRemaining =
    liveAttempt.mode === 'baseline_sample' &&
    remainingCount > 0 &&
    !hasRemainingDone;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300">
                <Lock className="h-3 w-3" />
                Submitted · Read-Only
              </span>
              <span className="rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-700 dark:text-indigo-300">
                {MODE_LABELS[liveAttempt.mode]}
              </span>
            </div>
            <h2 className="text-base font-semibold">{liveAttempt.title}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums-mono">
              {liveAttempt.completedDate ?? '-'} · Score {liveAttempt.score ?? correctCount}/
              {liveAttempt.maxScore ?? liveAttempt.questions.length} · {incorrectCount} incorrect ·{' '}
              {blankCount} blank
              {!liveAttempt.isUntimed && pauseCount > 0 ? ` · Paused ${pauseCount}x` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={answerKeyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-[11px] font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              AoPS Answer Key
              <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close review"
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {liveAttempt.questions.map((q) => {
            const isLucky = q.outcome === 'correct' && q.confidence === 'guess';
            const canLog = q.outcome === 'incorrect' || q.outcome === 'blank' || isLucky;
            const problemUrl = linkBuilder.isAllowedYear(liveAttempt.year)
              ? linkBuilder.buildProblemUrl(liveAttempt.year, q.number)
              : linkBuilder.getContestArchiveHubUrl();

            return (
              <div
                key={q.number}
                className="px-5 py-2.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <span className="w-8 tabular-nums-mono font-semibold text-slate-700 dark:text-slate-200">
                    Q{q.number}
                  </span>
                  <span className="w-10 tabular-nums-mono text-slate-600 dark:text-slate-300">
                    {q.selectedChoice ?? '-'}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                      isLucky
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                        : q.outcome === 'correct'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : q.outcome === 'incorrect'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {isLucky
                      ? 'Correct + Guess'
                      : q.outcome === 'correct'
                        ? 'Correct'
                        : q.outcome === 'incorrect'
                          ? 'Incorrect'
                          : 'Blank'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <a
                    href={problemUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30"
                  >
                    AoPS Solution
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  {canLog && (
                    <button
                      type="button"
                      onClick={() =>
                        openMistakeLogger({
                          year: liveAttempt.year,
                          problemNumber: q.number,
                          wasLuckyGuess: isLucky,
                          attemptId: liveAttempt.id,
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                        q.loggedToVault
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white'
                      }`}
                    >
                      {q.loggedToVault ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          In Vault
                        </>
                      ) : (
                        'Log Mistake'
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {canTryRemaining && (
          <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Your submitted Q1-Q{maxQuestionNum} score stays saved as-is. Want to try the remaining{' '}
              {remainingCount} questions from this paper?
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                launchExam({
                  year: liveAttempt.year,
                  mode: 'free_practice',
                  startQ: remainingStartQ,
                  endQ: view.pack.totalQuestions,
                  title: `${liveAttempt.year} Remaining Questions (Q${remainingStartQ}-Q${view.pack.totalQuestions})`,
                });
              }}
              className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-3.5 py-2 text-xs font-medium hover:bg-slate-800 dark:hover:bg-white shrink-0"
            >
              Try Remaining Q{remainingStartQ}-Q{view.pack.totalQuestions} ({remainingCount} Qs)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
