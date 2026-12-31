import { BookOpen, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function FormulaCardModal() {
  const { view, formulaCardOpen, setFormulaCardOpen, isStrictMockActive } = useApp();

  if (!formulaCardOpen || isStrictMockActive) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4"
      onClick={() => setFormulaCardOpen(false)}
    >
      <div
        className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-sm font-semibold">
              {view.pack.name} · 1-Page Formula &amp; Strategy Card
            </h2>
            <span className="hidden sm:inline text-[11px] text-slate-500 dark:text-slate-400">
              Auto-locked during Strict Timed Mock Mode
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFormulaCardOpen(false)}
            aria-label="Close Formula Card"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {view.pack.formulaCard.map((section) => (
            <section
              key={section.id}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-3.5 space-y-2"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                {section.title}
              </h3>
              <dl className="space-y-1.5">
                {section.items.map((item) => (
                  <div key={item.label} className="text-xs leading-relaxed">
                    <dt className="font-medium text-slate-900 dark:text-slate-100 inline">
                      {item.label}:{' '}
                    </dt>
                    <dd className="text-slate-600 dark:text-slate-300 inline">
                      {item.content}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
