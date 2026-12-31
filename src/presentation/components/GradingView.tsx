import { useState } from 'react';
import { Check, CheckCircle2, ExternalLink, Flag, HelpCircle, Minus, X } from 'lucide-react';
import type { ExamAttempt, QuestionOutcome } from '../../domain/types/attempt';
import { useApp } from '../context/AppContext';

interface GradingViewProps {
  readonly attempt: ExamAttempt;
  readonly onUpdateAttempt: (next: ExamAttempt) => void;
  readonly onCompleted: () => void;
  readonly onBackToCockpit: () => void;
}

export function GradingView({
  attempt,
  onUpdateAttempt,
  onCompleted,
  onBackToCockpit,
}: GradingViewProps) {
  const { container, view, openMistakeLogger, refresh } = useApp();
  const [answerKeyText, setAnswerKeyText] = useState(attempt.answerKeyInput ?? '');
  const [keyError, setKeyError] = useState<string | null>(null);

  const linkBuilder = view.pack.linkBuilder;
  const answerKeyUrl = linkBuilder.isAllowedYear(attempt.year)
    ? linkBuilder.buildAnswerKeyUrl(attempt.year)
    : linkBuilder.getContestArchiveHubUrl();

  const isSubset = attempt.questions.length < view.pack.totalQuestions;

  const applyAnswerKey = () => {
    const cleaned = answerKeyText.toUpperCase().replace(/[^A-E]/g, '');
    const maxQ = Math.max(...attempt.questions.map((q) => q.number));
    const useFullKeyAlignment = cleaned.length >= maxQ;
    const useSubsetAlignment = !useFullKeyAlignment && cleaned.length === attempt.questions.length;

    if (!useFullKeyAlignment && !useSubsetAlignment) {
      setKeyError(
        isSubset
          ? `Found ${cleaned.length} letters (A-E). Paste either the full ${view.pack.totalQuestions}-letter AoPS key or exactly ${attempt.questions.length} letters for this set.`
          : `Found ${cleaned.length} letters (A-E). Need ${attempt.questions.length} letters to auto-grade this set.`,
      );
      return;
    }
    setKeyError(null);
    const nextQuestions = attempt.questions.map((q, index) => {
      const expected = useFullKeyAlignment ? cleaned[q.number - 1] : cleaned[index];
      let outcome: QuestionOutcome;
      if (q.selectedChoice === null) {
        outcome = 'blank';
      } else if (q.selectedChoice === expected) {
        outcome = 'correct';
      } else {
        outcome = 'incorrect';
      }
      return { ...q, outcome };
    });
    const nextAttempt: ExamAttempt = {
      ...attempt,
      answerKeyInput: cleaned,
      questions: nextQuestions,
    };
    onUpdateAttempt(nextAttempt);
  };

  const setQuestionOutcome = (qNumber: number, outcome: QuestionOutcome) => {
    const nextQuestions = attempt.questions.map((q) =>
      q.number === qNumber ? { ...q, outcome } : q,
    );
    const nextAttempt: ExamAttempt = { ...attempt, questions: nextQuestions };
    onUpdateAttempt(nextAttempt);
  };

  const finishAttempt = () => {
    if (gradedCount < attempt.questions.length) {
      return;
    }
    container.completeAttempt.execute(attempt);
    refresh();
    onCompleted();
  };

  const correctCount = attempt.questions.filter((q) => q.outcome === 'correct').length;
  const incorrectCount = attempt.questions.filter((q) => q.outcome === 'incorrect').length;
  const blankCount = attempt.questions.filter(
    (q) => q.outcome === 'blank' || (q.outcome === undefined && q.selectedChoice === null),
  ).length;
  const luckyGuessCount = attempt.questions.filter(
    (q) => q.outcome === 'correct' && q.confidence === 'guess',
  ).length;
  const gradedCount = attempt.questions.filter((q) => q.outcome !== undefined).length;

  const reviewQueue = attempt.questions.filter(
    (q) =>
      q.outcome === 'incorrect' ||
      q.outcome === 'blank' ||
      (q.outcome === 'correct' && q.confidence === 'guess'),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Post-Exam Grading
          </p>
          <h1 className="text-xl font-semibold tracking-tight">{attempt.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={answerKeyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Official AoPS Answer Key
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a
            href={linkBuilder.getContestArchiveHubUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 px-2.5 py-2 text-xs text-slate-500 dark:text-slate-400 hover:underline"
          >
            Hub Fallback
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Auto-Grade Input */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1 space-y-1">
            <label
              htmlFor="answer-key-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              {isSubset
                ? `Paste the full ${view.pack.totalQuestions}-letter AoPS answer key (or just ${attempt.questions.length} letters for this set; spaces ignored)`
                : `Paste the official answer key letters (${attempt.questions.length} letters, spaces ignored)`}
            </label>
            <input
              id="answer-key-input"
              type="text"
              value={answerKeyText}
              onChange={(e) => {
                const value = e.target.value;
                setAnswerKeyText(value);
                setKeyError(null);
                onUpdateAttempt({ ...attempt, answerKeyInput: value });
              }}
              placeholder="e.g., ABCDEABCDE..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm tabular-nums-mono uppercase tracking-widest focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={applyAnswerKey}
            className="rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 px-4 py-2 text-xs font-medium hover:bg-slate-800 dark:hover:bg-white shrink-0"
          >
            Auto-Grade
          </button>
        </div>
        {keyError && <p className="text-xs text-rose-600 dark:text-rose-400">{keyError}</p>}
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Or tap Correct / Incorrect / Blank per question below. Questions marked{' '}
          <span className="font-medium text-slate-700 dark:text-slate-300">Correct + Guess</span>{' '}
          still count as +1 toward your score, and get added to the Vault so you can try solving
          them again on your own.
        </p>
      </section>

      {/* Score Summary */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Score (incl. guesses)</p>
          <p className="text-2xl font-semibold tabular-nums-mono mt-0.5">
            {correctCount}/{attempt.questions.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Incorrect</p>
          <p className="text-2xl font-semibold tabular-nums-mono text-rose-600 dark:text-rose-400 mt-0.5">
            {incorrectCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Blank</p>
          <p className="text-2xl font-semibold tabular-nums-mono text-slate-600 dark:text-slate-300 mt-0.5">
            {blankCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">Correct + Guess</p>
          <p className="text-2xl font-semibold tabular-nums-mono text-amber-600 dark:text-amber-400 mt-0.5">
            {luckyGuessCount}
          </p>
        </div>
      </section>

      {/* Review Queue */}
      {reviewQueue.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Review &amp; Log Queue ({reviewQueue.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {reviewQueue.map((q) => {
              const isLucky = q.outcome === 'correct' && q.confidence === 'guess';
              const problemUrl = linkBuilder.isAllowedYear(attempt.year)
                ? linkBuilder.buildProblemUrl(attempt.year, q.number)
                : linkBuilder.getContestArchiveHubUrl();

              return (
                <div
                  key={q.number}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="tabular-nums-mono text-sm font-semibold">
                        Q{q.number}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                          isLucky
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300'
                            : q.outcome === 'blank'
                              ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              : 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                        }`}
                      >
                        {isLucky ? 'Correct + Guess' : q.outcome === 'blank' ? 'Blank' : 'Incorrect'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Marked: {q.selectedChoice ?? '-'}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <a
                      href={problemUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
                    >
                      Open AoPS Solution
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        openMistakeLogger({
                          year: attempt.year,
                          problemNumber: q.number,
                          wasLuckyGuess: isLucky,
                          attemptId: attempt.id,
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-medium ${
                        q.loggedToVault
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white'
                      }`}
                    >
                      {q.loggedToVault ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          Logged
                        </>
                      ) : (
                        'Log Mistake'
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Per-Question Quick Grid */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            All Questions ({gradedCount}/{attempt.questions.length} graded)
          </h2>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-96 overflow-y-auto">
          {attempt.questions.map((q) => (
            <div
              key={q.number}
              className="px-4 py-2 flex items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-8 tabular-nums-mono font-semibold text-slate-700 dark:text-slate-200">
                  Q{q.number}
                </span>
                <span className="w-8 tabular-nums-mono text-slate-500 dark:text-slate-400">
                  {q.selectedChoice ?? '-'}
                </span>
                {q.interactionState === 'flagged' && (
                  <Flag className="h-3.5 w-3.5 text-amber-500" aria-label="Flagged" />
                )}
                {q.confidence === 'guess' && (
                  <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                    <HelpCircle className="h-3 w-3" />
                    Guess
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'correct', label: 'Correct', icon: Check },
                    { id: 'incorrect', label: 'Incorrect', icon: X },
                    { id: 'blank', label: 'Blank', icon: Minus },
                  ] as const
                ).map(({ id, label, icon: Icon }) => {
                  const active = q.outcome === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setQuestionOutcome(q.number, id)}
                      className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium border transition-colors ${
                        active
                          ? id === 'correct'
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : id === 'incorrect'
                              ? 'border-rose-600 bg-rose-600 text-white'
                              : 'border-slate-600 bg-slate-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span className="hidden sm:inline">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Actions */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          {gradedCount < attempt.questions.length ? (
            <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
              Grade {attempt.questions.length - gradedCount} remaining question
              {attempt.questions.length - gradedCount === 1 ? '' : 's'} above (paste the AoPS
              Answer Key or tap Correct / Incorrect) before submitting.
            </p>
          ) : (
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Submitting locks your answers and score as read-only. You can still review them
              anytime in Progress.
            </p>
          )}
        </div>
        <div className="flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToCockpit}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Back to Sheet
          </button>
          <button
            type="button"
            disabled={gradedCount < attempt.questions.length}
            onClick={finishAttempt}
            className={`rounded-lg px-5 py-2.5 text-xs font-medium transition-colors ${
              gradedCount < attempt.questions.length
                ? 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white'
            }`}
          >
            Save Score &amp; Finish
          </button>
        </div>
      </div>
    </div>
  );
}
