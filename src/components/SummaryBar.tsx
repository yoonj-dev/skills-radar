import { Rss } from 'lucide-react';
import { formatShortDateTime, type Strings } from '../i18n';
import type { Locale } from '../types';

interface SummaryBarProps {
  t: Strings;
  locale: Locale;
  changes7d: number;
  repoCount: number;
  skillCount: number;
  lastChecked: string | null;
}

export function SummaryBar({
  t,
  locale,
  changes7d,
  repoCount,
  skillCount,
  lastChecked,
}: SummaryBarProps) {
  return (
    <section
      aria-label="Summary metrics"
      className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-200 dark:bg-zinc-800 sm:grid-cols-4"
    >
      <div className="bg-white dark:bg-zinc-900 px-3.5 py-3 sm:px-4">
        <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          {t.summary.changes7d}
        </div>
        <div className="mt-1 font-mono-tight text-lg font-semibold text-zinc-950 dark:text-zinc-50">
          {changes7d}
          {t.summary.unitItems ? (
            <span className="ml-0.5 text-xs font-normal text-zinc-500 dark:text-zinc-400">
              {t.summary.unitItems}
            </span>
          ) : null}
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 px-3.5 py-3 sm:px-4">
        <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          {t.summary.watchedRepos}
        </div>
        <div className="mt-1 font-mono-tight text-lg font-semibold text-zinc-950 dark:text-zinc-50">
          {repoCount}
          {t.summary.unitRepos ? (
            <span className="ml-0.5 text-xs font-normal text-zinc-500 dark:text-zinc-400">
              {t.summary.unitRepos}
            </span>
          ) : null}
          <span className="ml-2 font-mono-tight text-[11px] font-normal text-zinc-500 dark:text-zinc-400">
            · {skillCount} {t.summary.indexedSkills}
          </span>
        </div>
      </div>

      <div className="bg-white dark:bg-zinc-900 px-3.5 py-3 sm:px-4">
        <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          {t.summary.lastChecked}
        </div>
        <div className="mt-1.5 font-mono-tight text-xs font-medium text-zinc-800 dark:text-zinc-200">
          {formatShortDateTime(lastChecked, locale)}
        </div>
      </div>

      <div className="flex items-center justify-between bg-white dark:bg-zinc-900 px-3.5 py-3 sm:px-4">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
            RSS 2.0
          </div>
          <a
            href="/feed.xml"
            className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline"
          >
            <Rss className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.summary.rss}</span>
          </a>
        </div>
        <span className="hidden rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-1.5 py-0.5 font-mono-tight text-[10px] text-zinc-500 dark:text-zinc-400 sm:inline">
          /feed.xml
        </span>
      </div>
    </section>
  );
}
