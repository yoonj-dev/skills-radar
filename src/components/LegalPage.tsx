import type { Strings } from '../i18n';
import type { RoutePath } from '../types';

interface LegalPageProps {
  t: Strings;
  route: Exclude<RoutePath, '/'>;
  onGoHome: () => void;
}

export function LegalPage({ t, route, onGoHome }: LegalPageProps) {
  const isPrivacy = route === '/privacy';
  const title = isPrivacy ? t.legal.privacyTitle : t.legal.termsTitle;
  const updated = isPrivacy ? t.legal.privacyUpdated : t.legal.termsUpdated;
  const sections = isPrivacy ? t.legal.privacySections : t.legal.termsSections;

  return (
    <article className="mx-auto max-w-2xl rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8">
      <button
        type="button"
        onClick={onGoHome}
        className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline"
      >
        {t.footer.backHome}
      </button>

      <h1 className="mt-4 text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
        {title}
      </h1>
      <p className="mt-1 font-mono-tight text-[11px] text-zinc-500 dark:text-zinc-400">
        {updated}
      </p>

      <div className="mt-6 space-y-5">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {section.heading}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </article>
  );
}
