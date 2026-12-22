import type { Strings } from '../i18n';
import type { RoutePath } from '../types';

interface FooterProps {
  t: Strings;
  onNavigate: (route: RoutePath) => void;
}

export function Footer({ t, onNavigate }: FooterProps) {
  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, route: RoutePath) => {
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <footer className="mt-14 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-7 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="font-medium text-zinc-700 dark:text-zinc-300">
            Skills Radar · skills.on-tap.xyz
          </p>
          <p>{t.footer.attribution}</p>
          <p>{t.footer.openSourceNotice}</p>
        </div>

        <nav aria-label="Footer links" className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1">
          <a
            href="/feed.xml"
            className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline"
          >
            RSS
          </a>
          <a
            href="https://github.com/yoonj-dev/skills-radar"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline"
          >
            GitHub
          </a>
          <a
            href="/privacy"
            onClick={(e) => handleLink(e, '/privacy')}
            className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline"
          >
            {t.footer.privacy}
          </a>
          <a
            href="/terms"
            onClick={(e) => handleLink(e, '/terms')}
            className="hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline"
          >
            {t.footer.terms}
          </a>
        </nav>
      </div>
    </footer>
  );
}
