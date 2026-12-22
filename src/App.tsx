import { useEffect, useMemo, useState } from 'react';
import reposData from '../repos.json';
import stateData from '../data/state.json';
import changelogData from '../data/changelog.json';
import { getStoredLocale, setStoredLocale, STRINGS } from './i18n';
import {
  applyThemeToDom,
  getStoredThemeMode,
  resolveTheme,
  toggleTheme,
  type ResolvedTheme,
  type ThemeMode,
} from './theme';
import type {
  CategoryFilter,
  ChangelogEntry,
  Locale,
  RepoConfig,
  RoutePath,
  TabId,
  WatcherState,
} from './types';
import { Header } from './components/Header';
import { SummaryBar } from './components/SummaryBar';
import { FilterBar } from './components/FilterBar';
import { TimelineView } from './components/TimelineView';
import { ReposView } from './components/ReposView';
import { LegalPage } from './components/LegalPage';
import { Footer } from './components/Footer';

const REPOS = (reposData as RepoConfig[]).filter((r) => r.enabled);
const STATE = stateData as WatcherState;
const CHANGELOG = changelogData as ChangelogEntry[];

function readRoute(): RoutePath {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/privacy') return '/privacy';
  if (path === '/terms') return '/terms';
  return '/';
}

export default function App() {
  const [route, setRoute] = useState<RoutePath>(() => readRoute());
  const [locale, setLocale] = useState<Locale>(() => getStoredLocale());
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getStoredThemeMode());
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    resolveTheme(getStoredThemeMode())
  );

  const [tab, setTab] = useState<TabId>('timeline');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [repoId, setRepoId] = useState<string>('all');
  const [query, setQuery] = useState<string>('');

  const t = STRINGS[locale];

  useEffect(() => {
    const resolved = applyThemeToDom(themeMode, false);
    setResolvedTheme(resolved);

    if (themeMode !== 'auto' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => {
      setResolvedTheme(applyThemeToDom('auto', false));
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [themeMode]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    const onPopState = () => setRoute(readRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = (nextRoute: RoutePath) => {
    if (nextRoute !== route) {
      window.history.pushState({}, '', nextRoute);
      setRoute(nextRoute);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleToggleLocale = () => {
    const next: Locale = locale === 'ko' ? 'en' : 'ko';
    setLocale(next);
    setStoredLocale(next);
  };

  const handleToggleTheme = () => {
    const result = toggleTheme(themeMode);
    setThemeMode(result.mode);
    setResolvedTheme(result.resolved);
  };

  const handleResetFilters = () => {
    setCategory('all');
    setRepoId('all');
    setQuery('');
  };

  const totalSkills = useMemo(() => {
    return Object.values(STATE.repos).reduce(
      (sum, repo) => sum + Object.keys(repo.skills || {}).length,
      0
    );
  }, []);

  const changes7d = useMemo(() => {
    const anchor = STATE.last_checked ? new Date(STATE.last_checked).getTime() : Date.now();
    const cutoff = anchor - 7 * 24 * 60 * 60 * 1000;
    return CHANGELOG.filter((entry) => {
      const ts = new Date(entry.date).getTime();
      return !Number.isNaN(ts) && ts >= cutoff;
    }).length;
  }, []);

  const filteredChangelog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHANGELOG.filter((entry) => {
      if (category !== 'all' && entry.category !== category) return false;
      if (repoId !== 'all' && entry.repo_id !== repoId) return false;
      if (q) {
        const hay = `${entry.skill_name} ${entry.summary} ${entry.skill_path} ${entry.repo}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [category, repoId, query]);

  const filteredRepos = useMemo(() => {
    const q = query.trim().toLowerCase();
    return REPOS.filter((repo) => {
      if (category !== 'all' && repo.category !== category) return false;
      if (repoId !== 'all' && repo.id !== repoId) return false;
      if (q) {
        if (repo.repo.toLowerCase().includes(q) || repo.license_note.toLowerCase().includes(q)) {
          return true;
        }
        const st = STATE.repos[repo.id];
        if (!st) return false;
        return Object.entries(st.skills).some(
          ([path, meta]) =>
            path.toLowerCase().includes(q) ||
            meta.name.toLowerCase().includes(q) ||
            meta.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [category, repoId, query]);

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Header
        t={t}
        locale={locale}
        onToggleLocale={handleToggleLocale}
        themeMode={themeMode}
        resolvedTheme={resolvedTheme}
        onToggleTheme={handleToggleTheme}
        onGoHome={() => handleNavigate('/')}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 sm:px-6 sm:pt-8">
        {route !== '/' ? (
          <LegalPage t={t} route={route} onGoHome={() => handleNavigate('/')} />
        ) : (
          <div className="space-y-6">
            <SummaryBar
              t={t}
              locale={locale}
              changes7d={changes7d}
              repoCount={REPOS.length}
              skillCount={totalSkills}
              lastChecked={STATE.last_checked}
            />

            <div className="flex items-center gap-1 border-b border-zinc-200 dark:border-zinc-800">
              {(['timeline', 'repos'] as TabId[]).map((id) => {
                const active = tab === id;
                const count = id === 'timeline' ? filteredChangelog.length : filteredRepos.length;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative -mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-zinc-950 text-zinc-950 dark:border-zinc-50 dark:text-zinc-50'
                        : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                    }`}
                  >
                    <span>{t.tabs[id]}</span>
                    <span className="rounded bg-zinc-200/70 dark:bg-zinc-800 px-1.5 py-0.5 font-mono-tight text-[10px] font-medium text-zinc-600 dark:text-zinc-400">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <FilterBar
              t={t}
              category={category}
              onCategoryChange={setCategory}
              repoId={repoId}
              onRepoChange={setRepoId}
              query={query}
              onQueryChange={setQuery}
              repos={REPOS}
              resultCount={tab === 'timeline' ? filteredChangelog.length : filteredRepos.length}
            />

            {tab === 'timeline' ? (
              <TimelineView
                t={t}
                locale={locale}
                entries={filteredChangelog}
                onResetFilters={handleResetFilters}
              />
            ) : (
              <ReposView
                t={t}
                locale={locale}
                repos={filteredRepos}
                repoStates={STATE.repos}
                query={query}
              />
            )}
          </div>
        )}
      </main>

      <Footer t={t} onNavigate={handleNavigate} />
    </div>
  );
}
