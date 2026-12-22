import { useEffect, useRef, useState } from 'react';
import { Globe, Monitor, Moon, MoreHorizontal, Radar, Sun } from 'lucide-react';
import type { Strings } from '../i18n';
import type { ResolvedTheme, ThemeMode } from '../theme';
import type { Locale } from '../types';

interface HeaderProps {
  t: Strings;
  locale: Locale;
  onToggleLocale: () => void;
  themeMode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  onToggleTheme: () => void;
  onGoHome: () => void;
}

export function Header({
  t,
  locale,
  onToggleLocale,
  themeMode,
  resolvedTheme,
  onToggleTheme,
  onGoHome,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const themeText =
    themeMode === 'auto'
      ? t.controls.themeAuto
      : themeMode === 'dark'
        ? t.controls.themeDark
        : t.controls.themeLight;

  const ThemeIcon = themeMode === 'auto' ? Monitor : resolvedTheme === 'dark' ? Moon : Sun;

  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="group flex min-w-0 items-center gap-2.5 text-left focus:outline-none"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sky-600 dark:text-sky-400">
            <Radar className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Skills Radar
              <span className="hidden rounded border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-1.5 py-0.5 font-mono-tight text-[10px] font-medium text-zinc-500 dark:text-zinc-400 sm:inline">
                on-tap.xyz
              </span>
            </span>
            <span className="hidden truncate text-[11px] text-zinc-500 dark:text-zinc-400 sm:block">
              {t.tagline}
            </span>
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleLocale}
            aria-label={locale === 'ko' ? 'Switch to English' : '한국어로 전환'}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <Globe className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
            <span>{t.controls.langToggle}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`${t.controls.themeLabel} (${themeText})`}
            title={`${t.controls.themeLabel}: ${themeText}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <ThemeIcon className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
            <span className="hidden sm:inline">{themeText}</span>
          </button>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              data-brand-context-menu="true"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={t.controls.moreMenu}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1.5 w-52 overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-1 shadow-lg shadow-zinc-950/5 dark:shadow-zinc-950/40"
              >
                <a
                  role="menuitem"
                  href="https://brand-ui.on-tap.xyz/donate"
                  data-brand-open-donate="true"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center rounded-md px-2.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  {t.controls.donate}
                </a>
                <a
                  role="menuitem"
                  href="https://dev.on-tap.xyz"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center rounded-md px-2.5 py-2 text-xs font-medium text-zinc-700 dark:text-zinc-200 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  {t.controls.devPage}
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
