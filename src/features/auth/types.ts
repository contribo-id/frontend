import type { DifficultyLevel, ProjectCategory } from '../projects/types';

export type UserRole = 'user' | 'admin';

/** Bentuk mentah user dari `GET /api/v1/me` (ProfileController::present). */
export interface ApiMeResponse {
  id: number;
  /** Kosong untuk akun admin, karena admin masuk dengan email + password tanpa GitHub. */
  github_login: string | null;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
  cv_url: string | null;
  role: string;
  level: DifficultyLevel | null;
  profile_public: boolean;
  areas: ProjectCategory[];
  onboarded: boolean;
  maintained_project_ids: number[];
  /** true bila user sudah mengizinkan Contribo membuat repo (scope public_repo). */
  github_repo_access?: boolean;
}

/** State pengguna terautentikasi di frontend. */
export interface AuthUser {
  id: number;
  login: string;
  name: string;
  initials: string;
  avatar_url: string | null;
  role: UserRole;
  maintained_project_ids: number[];
  areas: ProjectCategory[];
  level: DifficultyLevel;
  onboarded: boolean;
  profile_public: boolean;
  cv_url?: string;
  /** false untuk user lama yang perlu login GitHub ulang agar bisa membuat repo project. */
  github_repo_access: boolean;
}

function makeInitials(name: string, login: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (name || login || 'A').slice(0, 2).toUpperCase();
}

/** Petakan respons `GET /api/v1/me` menjadi `AuthUser` frontend. */
export function mapApiMeToAuthUser(me: ApiMeResponse): AuthUser {
  const role: UserRole = me.role === 'admin' ? 'admin' : 'user';

  // Admin tidak punya akun GitHub: tampilkan nama atau email sebagai gantinya.
  const login = me.github_login ?? '';
  const name = me.name || login || me.email || 'Admin';

  return {
    id: me.id,
    login,
    name,
    initials: makeInitials(name, login),
    avatar_url: me.avatar_url,
    role,
    maintained_project_ids: me.maintained_project_ids ?? [],
    areas: me.areas ?? [],
    level: me.level ?? 'beginner',
    onboarded: Boolean(me.onboarded),
    profile_public: Boolean(me.profile_public),
    cv_url: me.cv_url ?? undefined,
    github_repo_access: Boolean(me.github_repo_access),
  };
}

/** Teks pengenal di navigasi: @username GitHub untuk user, nama/email untuk admin (tanpa GitHub). */
export function userHandle(user: Pick<AuthUser, 'login' | 'name'>): string {
  return user.login ? `@${user.login}` : user.name;
}
