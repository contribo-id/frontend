import type { DifficultyLevel, ProjectCategory } from '../projects/types';

export type UserRole = 'contributor' | 'maintainer' | 'admin';

/** Bentuk mentah user dari `GET /api/v1/me` (ProfileController::present). */
export interface ApiMeResponse {
  id: number;
  github_login: string;
  name: string;
  email: string | null;
  avatar_url: string | null;
  cv_url: string | null;
  role: string;
  level: DifficultyLevel | null;
  profile_public: boolean;
  areas: ProjectCategory[];
  onboarded: boolean;
  maintained_project_ids: number[];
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
}

function makeInitials(name: string, login: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (name || login).slice(0, 2).toUpperCase();
}

/** Petakan respons `GET /api/v1/me` menjadi `AuthUser` frontend. */
export function mapApiMeToAuthUser(me: ApiMeResponse): AuthUser {
  const isMaintainer = (me.maintained_project_ids?.length ?? 0) > 0;
  const role: UserRole =
    me.role === 'admin' ? 'admin' : me.role === 'maintainer' || isMaintainer ? 'maintainer' : 'contributor';

  return {
    id: me.id,
    login: me.github_login,
    name: me.name || me.github_login,
    initials: makeInitials(me.name, me.github_login),
    avatar_url: me.avatar_url,
    role,
    maintained_project_ids: me.maintained_project_ids ?? [],
    areas: me.areas ?? [],
    level: me.level ?? 'beginner',
    onboarded: Boolean(me.onboarded),
    profile_public: Boolean(me.profile_public),
    cv_url: me.cv_url ?? undefined,
  };
}
