export type ThemeMode = 'auto' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEYS = ['theme'] as const;

export function getStoredThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem('theme');
    if (raw === 'light' || raw === 'dark' || raw === 'auto') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'auto';
}

export function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode === 'light' || mode === 'dark') return mode;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function applyThemeToDom(mode: ThemeMode, persist = true): ResolvedTheme {
  const resolved = resolveTheme(mode);
  const isDark = resolved === 'dark';

  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    const body = document.body;

    root.classList.remove('light', 'dark');
    root.classList.add(resolved);
    root.setAttribute('data-theme', resolved);
    root.style.colorScheme = isDark ? 'dark' : 'only light';

    if (body) {
      body.classList.remove('light', 'dark');
      body.classList.add(resolved);
      body.setAttribute('data-theme', resolved);
    }

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? '#09090b' : '#fafafa');
    }
  }

  if (persist && typeof window !== 'undefined') {
    try {
      for (const key of STORAGE_KEYS) {
        window.localStorage.setItem(key, mode);
      }
    } catch {
      // ignore storage errors
    }
  }

  return resolved;
}

export function toggleTheme(mode: ThemeMode): { mode: ThemeMode; resolved: ResolvedTheme } {
  const isDomDark =
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark') ||
        document.documentElement.getAttribute('data-theme') === 'dark'
      : resolveTheme(mode) === 'dark';

  const nextMode: ThemeMode = mode === 'auto' ? (isDomDark ? 'light' : 'dark') : 'auto';
  const resolved = applyThemeToDom(nextMode, true);
  return { mode: nextMode, resolved };
}
