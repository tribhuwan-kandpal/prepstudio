import {
  BookOpen,
  Calendar,
  Compass,
  Layers,
  Lock,
  Moon,
  Settings,
  Sun,
  Timer,
  TrendingUp,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useApp, type AppTab } from '../context/AppContext';

const NAV_ITEMS: readonly { id: AppTab; label: string; icon: typeof Compass }[] = [
  { id: 'today', label: 'Today', icon: Compass },
  { id: 'cockpit', label: 'Exam Cockpit', icon: Timer },
  { id: 'vault', label: 'Vault & Playbook', icon: Layers },
  { id: 'progress', label: 'Progress', icon: TrendingUp },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Layout({ children }: { children: ReactNode }) {
  const {
    view,
    activeTab,
    setActiveTab,
    formulaCardOpen,
    setFormulaCardOpen,
    isStrictMockActive,
    activeAttempt,
    unfinishedDrafts,
    openDraft,
    updateSettings,
  } = useApp();

  const pillDraft = activeAttempt ?? unfinishedDrafts[0] ?? null;
  const answeredInActive = pillDraft
    ? pillDraft.questions.filter((q) => q.selectedChoice !== null).length
    : 0;

  const { daysRemaining } = view.missionPlan;
  const countdownText =
    daysRemaining > 0
      ? `${daysRemaining}d to ${view.pack.shortName}`
      : daysRemaining === 0
        ? 'Test Day'
        : `${view.pack.shortName} done`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('today')}
              className="flex items-center gap-2 font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-mono text-xs font-bold">
                PS
              </span>
              <span className="hidden sm:inline">PrepStudio</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              title={
                view.settings.examDateConfirmed
                  ? `Confirmed test date: ${view.settings.examDate}`
                  : `Provisional date (${view.settings.examDate}). Click to confirm in Settings.`
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 transition-colors whitespace-nowrap"
            >
              <Calendar className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="tabular-nums-mono">{countdownText}</span>
              {!view.settings.examDateConfirmed && (
                <span className="text-[10px] uppercase tracking-wider text-amber-700 dark:text-amber-400 font-semibold">
                  Provisional
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {pillDraft && activeTab !== 'cockpit' && (
              <button
                type="button"
                onClick={() => openDraft(pillDraft.id)}
                className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 dark:border-indigo-500/40 bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors whitespace-nowrap"
              >
                <Timer className="h-3.5 w-3.5" />
                <span className="tabular-nums-mono">
                  {pillDraft.status === 'grading'
                    ? 'Finish Grading'
                    : `Resume (${answeredInActive}/${pillDraft.questions.length})`}
                </span>
              </button>
            )}

            <button
              type="button"
              disabled={isStrictMockActive}
              onClick={() => setFormulaCardOpen(!formulaCardOpen)}
              title={
                isStrictMockActive
                  ? 'Formula Card is locked during Strict Timed Mock Mode.'
                  : 'Open 1-page Formula & Strategy Card'
              }
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                isStrictMockActive
                  ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {isStrictMockActive ? (
                <Lock className="h-3.5 w-3.5" />
              ) : (
                <BookOpen className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {isStrictMockActive ? 'Card Locked' : 'Formula Card'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                updateSettings({
                  theme: view.settings.theme === 'dark' ? 'light' : 'dark',
                })
              }
              aria-label="Toggle light or dark mode"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {view.settings.theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <nav className="max-w-5xl mx-auto px-4 flex items-center gap-1 overflow-x-auto border-t border-slate-100 dark:border-slate-800/80">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            const showDueBadge = id === 'vault' && view.dueVaultItems.length > 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium transition-colors whitespace-nowrap border-b-2 ${
                  active
                    ? 'border-indigo-600 dark:border-indigo-400 text-slate-900 dark:text-slate-100'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                {showDueBadge && (
                  <span className="ml-0.5 inline-flex items-center justify-center rounded-full bg-indigo-100 dark:bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums-mono text-indigo-700 dark:text-indigo-300">
                    {view.dueVaultItems.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6">{children}</main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
        PrepStudio v1.3 · Local-first · Zero accounts, zero tracking · External links open only when clicked.
      </footer>
    </div>
  );
}
