import { ExternalLink, FileCode2, GitCommitHorizontal } from 'lucide-react';
import { formatDateGroup, type Strings } from '../i18n';
import type { ChangelogEntry, ChangeType, Locale } from '../types';

interface TimelineViewProps {
  t: Strings;
  locale: Locale;
  entries: ChangelogEntry[];
  onResetFilters: () => void;
}

const CHANGE_BADGE_STYLE: Record<ChangeType, string> = {
  added:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300',
  updated:
    'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/70 dark:bg-sky-950/60 dark:text-sky-300',
  removed:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300',
};

export function TimelineView({ t, locale, entries, onResetFilters }: TimelineViewProps) {
  if (entries.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 px-6 py-14 text-center">
        <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
          {t.timeline.emptyTitle}
        </p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          {t.timeline.emptyDesc}
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-4 inline-flex h-8 items-center rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          {t.timeline.resetFilters}
        </button>
      </div>
    );
  }

  const groups: Array<{ dateKey: string; items: ChangelogEntry[] }> = [];
  for (const entry of entries) {
    const dateKey = entry.date.slice(0, 10);
    const last = groups[groups.length - 1];
    if (last && last.dateKey === dateKey) {
      last.items.push(entry);
    } else {
      groups.push({ dateKey, items: [entry] });
    }
  }

  return (
    <div className="space-y-8">
      {groups.map((group) => (
        <section key={group.dateKey} aria-label={group.dateKey}>
          <div className="mb-3 flex items-center gap-3">
            <h2 className="shrink-0 font-mono-tight text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              {formatDateGroup(group.dateKey, locale)}
            </h2>
            <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
            <span className="shrink-0 font-mono-tight text-[11px] text-zinc-500 dark:text-zinc-400">
              {group.items.length}
            </span>
          </div>

          <div className="divide-y divide-zinc-200 dark:divide-zinc-800 overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
            {group.items.map((item) => (
              <article
                key={item.id}
                className="p-4 transition-colors hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${CHANGE_BADGE_STYLE[item.change_type]}`}
                    >
                      {t.changeTypes[item.change_type]}
                    </span>
                    <span className="inline-flex items-center rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-1.5 py-0.5 font-mono-tight text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
                      {item.repo}
                    </span>
                    <span className="rounded border border-zinc-200/80 dark:border-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                      {t.categories[item.category]}
                    </span>
                  </div>

                  <span className="font-mono-tight text-[11px] text-zinc-400 dark:text-zinc-500">
                    {item.date.slice(11, 16)} UTC
                  </span>
                </div>

                <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                      {item.skill_name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                      {item.summary}
                    </p>
                    <p className="mt-1.5 truncate font-mono-tight text-[11px] text-zinc-400 dark:text-zinc-500">
                      {item.skill_path}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                    <a
                      href={item.diff_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-7 items-center gap-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-700"
                    >
                      <GitCommitHorizontal className="h-3 w-3" aria-hidden="true" />
                      <span>{t.timeline.diffLink}</span>
                    </a>
                    {item.change_type !== 'removed' && (
                      <a
                        href={item.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-7 items-center gap-1 rounded border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
                      >
                        <FileCode2 className="h-3 w-3" aria-hidden="true" />
                        <span>{t.timeline.sourceLink}</span>
                        <ExternalLink className="h-2.5 w-2.5 text-zinc-400" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
