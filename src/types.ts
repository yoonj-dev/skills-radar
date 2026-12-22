export type Category = 'official' | 'engineering' | 'security' | 'research' | 'directory';
export type CategoryFilter = 'all' | Category;
export type ChangeType = 'added' | 'updated' | 'removed';
export type Locale = 'ko' | 'en';
export type TabId = 'timeline' | 'repos';
export type RoutePath = '/' | '/privacy' | '/terms';

export interface RepoConfig {
  id: string;
  repo: string;
  branch: string;
  category: Category;
  license_note: string;
  enabled: boolean;
}

export interface SkillMeta {
  sha: string;
  name: string;
  description: string;
  last_updated: string | null;
}

export interface RepoState {
  repo: string;
  branch: string;
  category: Category;
  license_note: string;
  last_checked: string | null;
  last_updated: string | null;
  head_sha: string | null;
  status: string;
  error: string | null;
  skills: Record<string, SkillMeta>;
}

export interface WatcherState {
  schema_version: number;
  last_checked: string | null;
  repos: Record<string, RepoState>;
}

export interface ChangelogEntry {
  id: string;
  date: string;
  repo: string;
  repo_id: string;
  category: Category;
  skill_path: string;
  skill_name: string;
  change_type: ChangeType;
  old_sha: string | null;
  new_sha: string | null;
  diff_url: string;
  source_url: string;
  summary: string;
}
