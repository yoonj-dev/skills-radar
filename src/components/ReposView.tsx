import { useState } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Scale } from 'lucide-react';
import { formatShortDate, type Strings } from '../i18n';
import type { Locale, RepoConfig, RepoState } from '../types';

interface ReposViewProps {
  t: Strings;
  locale: Locale;
  repos: RepoConfig[];
  repoStates: Record<string, RepoState>;
  query: string;
}

export function ReposView({ t, locale, repos, repoStates, query }: ReposViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const needle = query.trim().toLowerCase();

  if (repos.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-zinc-300 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 px-6 py-14 text-center">
        <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
          {t.repos.emptyTitle}
        </p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          {t.repos.emptyDesc}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {repos.map((repo) => {
        const state = repoStates[repo.id];
        const allSkills = state ? Object.entries(state.skills) : [];
        const matchingSkills = needle
          ? allSkills.filter(
              ([path, meta]) =>
                path.toLowerCase().includes(needle) ||
                meta.name.toLowerCase().includes(needle) ||
                meta.description.toLowerCase().includes(needle) ||
                repo.repo.toLowerCase().includes(needle)
            )
          : allSkills;
        const isExpanded = expandedId === repo.id;

        return (
          <article
            key={repo.id}
            className="flex flex-col rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="truncate font-mono-tight text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                    {repo.repo}
                  </h3>
                  <span className="rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 dark:text-zinc-300">
                    {t.categories[repo.category]}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span className="font-mono-tight font-medium text-zinc-700 dark:text-zinc-300">
                    {t.repos.skillsCount(allSkills.length)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Scale className="h-3 w-3" aria-hidden="true" />
                    {repo.license_note || '—'}
                  </span>
                  <span>
                    {t.repos.lastUpdated}:{' '}
                    <span className="font-mono-tight text-zinc-700 dark:text-zinc-300">
                      {state?.last_updated ? formatShortDate(state.last_updated, locale) : t.repos.noDate}
                    </span>
                  </span>
                </div>
              </div>

              <a
                href={`https://github.com/${repo.repo}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2 text-[11px] font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700"
              >
                <span>{t.repos.viewOnGithub}</span>
                <ExternalLink className="h-3 w-3 text-zinc-400" aria-hidden="true" />
              </a>
            </div>

            {allSkills.length === 0 ? (
              <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
                {t.repos.directoryNote}
              </p>
            ) : (
              <div className="mt-3 border-t border-zinc-100 dark:border-zinc-800 pt-2.5">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : repo.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-700 dark:text-sky-400 hover:underline"
                >
                  <span>
                    {isExpanded ? t.repos.hideSkills : `${t.repos.showSkills} (${matchingSkills.length})`}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>

                {isExpanded && (
                  <ul className="mt-2.5 max-h-60 divide-y divide-zinc-100 dark:divide-zinc-800 overflow-y-auto rounded-md border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/60">
                    {matchingSkills.length === 0 ? (
                      <li className="px-3 py-2 text-xs text-zinc-500 dark:text-zinc-400">
                        {t.repos.noSkillsMatch}
                      </li>
                    ) : (
                      matchingSkills.map(([path, meta]) => (
                        <li key={path} className="px-3 py-2">
                          <div className="flex items-center justify-between gap-2">
                            <a
                              href={`https://github.com/${repo.repo}/blob/${repo.branch}/${path}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="truncate text-xs font-medium text-zinc-900 dark:text-zinc-100 hover:text-sky-700 dark:hover:text-sky-400 hover:underline"
                            >
                              {meta.name}
                            </a>
                            <span className="shrink-0 font-mono-tight text-[10px] text-zinc-400 dark:text-zinc-500">
                              {meta.sha.slice(0, 7)}
                            </span>
                          </div>
                          {meta.description && (
                            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-zinc-500 dark:text-zinc-400">
                              {meta.description}
                            </p>
                          )}
                        </li>
                      ))
                    )}
                  </ul>
                )}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
