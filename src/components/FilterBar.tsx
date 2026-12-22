import { Search, X } from 'lucide-react';
import { CATEGORY_ORDER, type Strings } from '../i18n';
import type { CategoryFilter, RepoConfig } from '../types';

interface FilterBarProps {
  t: Strings;
  category: CategoryFilter;
  onCategoryChange: (c: CategoryFilter) => void;
  repoId: string;
  onRepoChange: (id: string) => void;
  query: string;
  onQueryChange: (q: string) => void;
  repos: RepoConfig[];
  resultCount: number;
}

export function FilterBar({
  t,
  category,
  onCategoryChange,
  repoId,
  onRepoChange,
  query,
  onQueryChange,
  repos,
  resultCount,
}: FilterBarProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
        {CATEGORY_ORDER.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              aria-pressed={active}
              className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950'
                  : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              {t.categories[cat]}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400 dark:text-zinc-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t.filters.searchPlaceholder}
            aria-label={t.filters.searchPlaceholder}
            className="h-9 w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 pl-8 pr-8 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-sky-500 dark:focus:border-sky-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label={t.filters.clearSearch}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-zinc-400 hover:text-zinc-700 dark:text-zinc-500 dark:hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={repoId}
            onChange={(e) => onRepoChange(e.target.value)}
            aria-label={t.filters.allRepos}
            className="h-9 min-w-0 flex-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 text-xs text-zinc-800 dark:text-zinc-200 focus:border-sky-500 dark:focus:border-sky-400 focus:outline-none sm:w-56 sm:flex-none"
          >
            <option value="all">{t.filters.allRepos}</option>
            {repos.map((r) => (
              <option key={r.id} value={r.id}>
                {r.repo}
              </option>
            ))}
          </select>

          <span className="shrink-0 font-mono-tight text-[11px] text-zinc-500 dark:text-zinc-400">
            {t.filters.showingCount(resultCount)}
          </span>
        </div>
      </div>
    </div>
  );
}
