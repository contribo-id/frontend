/**
 * Tipe domain katalog proyek dan issue.
 * Selaras dengan kontrak API di `docs/05-API-CONTRACT.md` §2 (Katalog).
 */

export type ProjectCategory = 'web' | 'mobile' | 'uiux' | 'data-ai' | 'devops' | 'tools';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

/** Batas aturan klaim issue sesuai PRD & API Contract. */
export const MAX_ACTIVE_CLAIMS = 2;
export const CLAIM_DURATION_DAYS = 7;

export interface MaintainerInfo {
  login: string;
  name: string;
  role: string;
}

export interface ProjectIssue {
  id: number;
  number: number;
  title: string;
  summary: string;
  difficulty: DifficultyLevel;
  good_first_issue: boolean;
  labels: string[];
  estimated_hours: number;
  /** Username pemegang klaim bila sedang diklaim orang lain; null bila tersedia. */
  claimed_by: string | null;
  /** Sisa hari klaim bila sedang diklaim. */
  claim_days_left?: number;
  github_url: string;
}

export interface ProjectRecord {
  /** ID di backend; dipakai untuk melaporkan project. Tidak ada pada data contoh. */
  id?: number;
  slug: string;
  name: string;
  full_name: string;
  category: ProjectCategory;
  difficulty: DifficultyLevel;
  status: 'Butuh kontributor' | 'Aktif';
  is_active?: boolean;
  summary: string;
  description: string;
  tech_stack: string[];
  estimated_effort_hours: number;
  github_url: string;
  chat_channel: string;
  chat_url: string;
  mentoring_hours: string;
  office_hours: string;
  maintainers: MaintainerInfo[];
  contribution_steps: string[];
  issues: ProjectIssue[];
  /** Ringkasan dari `GET /api/v1/projects`; issue lengkap baru dimuat di halaman detail. */
  open_issue_count?: number;
  good_first_issue_count?: number;
}

export const PROJECT_CATEGORIES: { id: 'all' | ProjectCategory; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'web', label: 'Web' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'uiux', label: 'UI/UX' },
  { id: 'data-ai', label: 'Data & AI' },
  { id: 'devops', label: 'DevOps' },
  { id: 'tools', label: 'Tools' },
];

export const DIFFICULTY_OPTIONS: { id: 'all' | DifficultyLevel; label: string }[] = [
  { id: 'all', label: 'Semua level' },
  { id: 'beginner', label: 'Pemula' },
  { id: 'intermediate', label: 'Menengah' },
  { id: 'advanced', label: 'Lanjut' },
];

export const CATEGORY_BADGE_STYLE: Record<ProjectCategory, string> = {
  web: 'bg-amber-50 text-amber-800 ring-amber-200',
  mobile: 'bg-sky-50 text-sky-800 ring-sky-200',
  uiux: 'bg-rose-50 text-rose-800 ring-rose-200',
  'data-ai': 'bg-cyan-50 text-cyan-800 ring-cyan-200',
  devops: 'bg-violet-50 text-violet-800 ring-violet-200',
  tools: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
};

export const DIFFICULTY_LABEL: Record<DifficultyLevel, string> = {
  beginner: 'Pemula',
  intermediate: 'Menengah',
  advanced: 'Lanjut',
};

export const DIFFICULTY_TEXT_STYLE: Record<DifficultyLevel, string> = {
  beginner: 'text-emerald-700',
  intermediate: 'text-amber-700',
  advanced: 'text-rose-700',
};
