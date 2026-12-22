import type { Category, CategoryFilter, ChangeType, Locale } from './types';

export interface Strings {
  tagline: string;
  tabs: {
    timeline: string;
    repos: string;
  };
  summary: {
    changes7d: string;
    watchedRepos: string;
    indexedSkills: string;
    lastChecked: string;
    rss: string;
    unitItems: string;
    unitRepos: string;
    unitSkills: string;
  };
  filters: {
    allRepos: string;
    searchPlaceholder: string;
    clearSearch: string;
    showingCount: (count: number) => string;
  };
  categories: Record<CategoryFilter, string>;
  changeTypes: Record<ChangeType, string>;
  timeline: {
    emptyTitle: string;
    emptyDesc: string;
    diffLink: string;
    sourceLink: string;
    resetFilters: string;
  };
  repos: {
    emptyTitle: string;
    emptyDesc: string;
    skillsCount: (count: number) => string;
    lastUpdated: string;
    noDate: string;
    directoryNote: string;
    viewOnGithub: string;
    showSkills: string;
    hideSkills: string;
    noSkillsMatch: string;
  };
  controls: {
    themeAuto: string;
    themeLight: string;
    themeDark: string;
    themeLabel: string;
    langToggle: string;
    moreMenu: string;
    donate: string;
    devPage: string;
  };
  footer: {
    attribution: string;
    openSourceNotice: string;
    privacy: string;
    terms: string;
    backHome: string;
  };
  legal: {
    privacyTitle: string;
    privacyUpdated: string;
    privacySections: Array<{ heading: string; body: string }>;
    termsTitle: string;
    termsUpdated: string;
    termsSections: Array<{ heading: string; body: string }>;
  };
}

export const CATEGORY_ORDER: CategoryFilter[] = [
  'all',
  'official',
  'engineering',
  'security',
  'research',
  'directory',
];

export const CATEGORY_META: Record<Category, { ko: string; en: string }> = {
  official: { ko: '공식', en: 'Official' },
  engineering: { ko: '엔지니어링', en: 'Engineering' },
  security: { ko: '보안', en: 'Security' },
  research: { ko: '리서치', en: 'Research' },
  directory: { ko: '디렉터리', en: 'Directory' },
};

export const STRINGS: Record<Locale, Strings> = {
  ko: {
    tagline: 'AI 에이전트 SKILL.md 변경 이력 레이더',
    tabs: {
      timeline: '타임라인',
      repos: '감시 저장소',
    },
    summary: {
      changes7d: '최근 7일 변경',
      watchedRepos: '감시 저장소',
      indexedSkills: '인덱싱 스킬',
      lastChecked: '마지막 확인',
      rss: 'RSS 구독',
      unitItems: '건',
      unitRepos: '개',
      unitSkills: '개',
    },
    filters: {
      allRepos: '전체 저장소',
      searchPlaceholder: '스킬 이름, 설명, 경로 검색…',
      clearSearch: '검색어 지우기',
      showingCount: (count) => `${count}건 표시 중`,
    },
    categories: {
      all: '전체',
      official: '공식',
      engineering: '엔지니어링',
      security: '보안',
      research: '리서치',
      directory: '디렉터리',
    },
    changeTypes: {
      added: '추가',
      updated: '수정',
      removed: '삭제',
    },
    timeline: {
      emptyTitle: '조건에 맞는 변경 이력이 없습니다',
      emptyDesc: '카테고리나 검색어를 조정해 보세요.',
      diffLink: 'Diff',
      sourceLink: 'SKILL.md',
      resetFilters: '필터 초기화',
    },
    repos: {
      emptyTitle: '조건에 맞는 저장소가 없습니다',
      emptyDesc: '다른 카테고리나 검색어를 선택해 보세요.',
      skillsCount: (count) => `SKILL.md ${count}개`,
      lastUpdated: '최근 스킬 업데이트',
      noDate: '기록 없음',
      directoryNote: 'SKILL.md가 없는 큐레이션 디렉터리 저장소입니다.',
      viewOnGithub: 'GitHub',
      showSkills: '스킬 목록 보기',
      hideSkills: '접기',
      noSkillsMatch: '일치하는 스킬이 없습니다.',
    },
    controls: {
      themeAuto: '자동',
      themeLight: '라이트',
      themeDark: '다크',
      themeLabel: '테마 전환',
      langToggle: 'EN',
      moreMenu: '더보기 메뉴',
      donate: '🍺 Buy me a beer (후원하기)',
      devPage: '🚀 개발자 페이지 (On Tap)',
    },
    footer: {
      attribution: 'GitHub 공개 저장소 메타데이터 및 SKILL.md blob SHA 기반으로 하루 1회 자동 수집됩니다.',
      openSourceNotice: '모든 스킬 저작권과 라이선스는 각 원작 저장소에 귀속됩니다. Skills Radar는 변경 메타데이터와 원본 링크만 제공합니다.',
      privacy: '개인정보처리방침',
      terms: '이용약관',
      backHome: '← 타임라인으로 돌아가기',
    },
    legal: {
      privacyTitle: '개인정보처리방침',
      privacyUpdated: '최종 업데이트: 2026-12-22',
      privacySections: [
        {
          heading: '1. 수집하는 개인정보',
          body: 'Skills Radar(skills.on-tap.xyz)는 회원가입, 로그인, 댓글 기능이 없는 완전 정적 웹사이트로 서버로 개인정보를 수집하거나 저장하지 않습니다.',
        },
        {
          heading: '2. 로컬 저장소(localStorage) 사용',
          body: '테마 모드(자동/라이트/다크) 및 언어 설정(KO/EN)을 기억하기 위해 브라우저 localStorage만 사용합니다. 이 데이터는 사용자 기기에만 보관되며 외부로 전송되지 않습니다.',
        },
        {
          heading: '3. 외부 링크 및 호스팅',
          body: '각 변경 항목의 GitHub 링크를 클릭하면 GitHub의 개인정보처리방침이 적용됩니다. 본 정적 사이트는 Cloudflare Pages를 통해 제공되며 기본 네트워크 보안 로그가 Cloudflare 정책에 따라 처리될 수 있습니다.',
        },
      ],
      termsTitle: '이용약관',
      termsUpdated: '최종 업데이트: 2026-12-22',
      termsSections: [
        {
          heading: '1. 서비스 목적',
          body: 'Skills Radar는 공개 GitHub 저장소의 SKILL.md 변경 이력을 정리해 보여주는 무료 참고용 체인지로그 서비스입니다.',
        },
        {
          heading: '2. 저작권 및 라이선스',
          body: '표시되는 모든 스킬 문서의 저작권과 라이선스는 각 원작 저장소에 있습니다. 본 서비스는 파일 본문을 복제·재배포하지 않으며 메타데이터(이름, 요약, SHA, 날짜)와 원본 링크만 제공합니다.',
        },
        {
          heading: '3. 보증의 부인',
          body: '본 서비스는 "있는 그대로(AS-IS)" 제공되며 GitHub API 제한, 저장소 구조 변경 또는 일시적 지연으로 인해 정보의 완전성·최신성이 보장되지 않을 수 있습니다.',
        },
      ],
    },
  },
  en: {
    tagline: 'Daily SKILL.md changelog across AI agent repos',
    tabs: {
      timeline: 'Timeline',
      repos: 'Watched Repos',
    },
    summary: {
      changes7d: 'Changes (7d)',
      watchedRepos: 'Watched Repos',
      indexedSkills: 'Indexed Skills',
      lastChecked: 'Last Checked',
      rss: 'RSS Feed',
      unitItems: '',
      unitRepos: '',
      unitSkills: '',
    },
    filters: {
      allRepos: 'All Repositories',
      searchPlaceholder: 'Search skill name, description, or path…',
      clearSearch: 'Clear search',
      showingCount: (count) => `${count} shown`,
    },
    categories: {
      all: 'All',
      official: 'Official',
      engineering: 'Engineering',
      security: 'Security',
      research: 'Research',
      directory: 'Directory',
    },
    changeTypes: {
      added: 'Added',
      updated: 'Updated',
      removed: 'Removed',
    },
    timeline: {
      emptyTitle: 'No matching changes found',
      emptyDesc: 'Try adjusting the category filter, repository, or search query.',
      diffLink: 'Diff',
      sourceLink: 'SKILL.md',
      resetFilters: 'Reset filters',
    },
    repos: {
      emptyTitle: 'No matching repositories',
      emptyDesc: 'Try a different category or search term.',
      skillsCount: (count) => `${count} SKILL.md`,
      lastUpdated: 'Last skill update',
      noDate: 'No record',
      directoryNote: 'Curated directory repository without SKILL.md blobs.',
      viewOnGithub: 'GitHub',
      showSkills: 'Show skills',
      hideSkills: 'Hide',
      noSkillsMatch: 'No skills match your search.',
    },
    controls: {
      themeAuto: 'Auto',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeLabel: 'Toggle theme',
      langToggle: 'KO',
      moreMenu: 'More menu',
      donate: '🍺 Buy me a beer',
      devPage: '🚀 Developer Page (On Tap)',
    },
    footer: {
      attribution: 'Updated once daily from public GitHub metadata and SKILL.md git blob SHAs.',
      openSourceNotice: 'All skills remain licensed and owned by their upstream repositories. Skills Radar indexes only change metadata and source links.',
      privacy: 'Privacy',
      terms: 'Terms',
      backHome: '← Back to Timeline',
    },
    legal: {
      privacyTitle: 'Privacy Policy',
      privacyUpdated: 'Last updated: 2026-12-22',
      privacySections: [
        {
          heading: '1. Information We Collect',
          body: 'Skills Radar (skills.on-tap.xyz) is a static website with no accounts, logins, or backend forms. We do not collect or store personal data.',
        },
        {
          heading: '2. Local Storage',
          body: 'We use browser localStorage solely to remember your theme preference (auto/light/dark) and language choice (KO/EN). These preferences stay on your device.',
        },
        {
          heading: '3. External Links & Hosting',
          body: 'Clicking repository or diff links takes you to GitHub under GitHub’s privacy policy. Static assets are served via Cloudflare Pages under Cloudflare’s standard operational policies.',
        },
      ],
      termsTitle: 'Terms of Use',
      termsUpdated: 'Last updated: 2026-12-22',
      termsSections: [
        {
          heading: '1. Purpose',
          body: 'Skills Radar is a free, read-only changelog tracking SKILL.md updates across public AI agent skill repositories.',
        },
        {
          heading: '2. Intellectual Property & Licenses',
          body: 'Every referenced skill remains subject to its upstream repository license. Skills Radar does not mirror full skill contents and displays only metadata (name, summary, SHA, timestamp) and direct GitHub links.',
        },
        {
          heading: '3. Disclaimer',
          body: 'This service is provided "as is" without warranties. GitHub API limits, upstream branch changes, or transient outages may delay or omit updates.',
        },
      ],
    },
  },
};

export function getStoredLocale(): Locale {
  if (typeof window === 'undefined') return 'ko';
  try {
    const val = window.localStorage.getItem('skills_radar_locale');
    if (val === 'en' || val === 'ko') return val;
  } catch {
    // ignore
  }
  return 'ko';
}

export function setStoredLocale(locale: Locale): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem('skills_radar_locale', locale);
  } catch {
    // ignore
  }
}

export function formatDateGroup(isoDate: string, locale: Locale): string {
  const datePart = isoDate.slice(0, 10);
  const dt = new Date(`${datePart}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return datePart;
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    weekday: 'short',
    timeZone: 'UTC',
  }).format(dt);
}

export function formatShortDateTime(iso: string | null, locale: Locale): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(dt);
}

export function formatShortDate(iso: string | null, locale: Locale): string {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dt);
}
