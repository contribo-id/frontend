/**
 * Rute dashboard per peran. Pola: `/dashboard/{peran}/{fitur}`.
 * Menambah fitur baru cukup menambah satu entri di DASHBOARD_FEATURES lalu memakai `dashboardPath`.
 *
 *   user  : /dashboard/user, /dashboard/user/maintainer, /dashboard/user/notifications, /dashboard/user/settings
 *   admin : /dashboard/admin, /dashboard/admin/maintainer, /dashboard/admin/notifications, /dashboard/admin/settings
 */

export type DashboardRole = 'user' | 'admin';

/** Fitur dashboard selain halaman utama. */
export const DASHBOARD_FEATURES = ['maintainer', 'notifications', 'settings'] as const;
export type DashboardFeature = (typeof DASHBOARD_FEATURES)[number];

/** Peran dashboard dari akun (null/belum masuk dianggap user). */
export function dashboardRole(user: { role: string } | null | undefined): DashboardRole {
  return user?.role === 'admin' ? 'admin' : 'user';
}

/** Path dashboard sesuai peran; tanpa `feature` berarti halaman utama peran itu. */
export function dashboardPath(user: { role: string } | null | undefined, feature?: DashboardFeature): string {
  const base = `/dashboard/${dashboardRole(user)}`;
  return feature ? `${base}/${feature}` : base;
}

export interface ParsedDashboardPath {
  /** Peran pada URL; bisa berbeda dari peran akun (nanti dialihkan). */
  role: DashboardRole;
  feature: DashboardFeature | null;
}

/**
 * Mengurai path dashboard, termasuk alamat lama (`/dashboard`, `/admin`, `/maintainer`,
 * `/settings`, `/notifications`) agar tautan tersimpan tetap bekerja. `fallbackRole` dipakai
 * untuk alamat lama yang tidak memuat peran. Mengembalikan null bila bukan path dashboard.
 */
export function parseDashboardPath(pathname: string, fallbackRole: DashboardRole): ParsedDashboardPath | null {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const parts = clean.split('/').filter(Boolean);

  if (parts[0] === 'dashboard') {
    const role: DashboardRole | null = parts[1] === 'admin' ? 'admin' : parts[1] === 'user' ? 'user' : null;
    if (parts.length === 1) return { role: fallbackRole, feature: null };
    if (!role) return null;
    if (parts.length === 2) return { role, feature: null };
    const feature = DASHBOARD_FEATURES.find((f) => f === parts[2]);
    return feature && parts.length === 3 ? { role, feature } : null;
  }

  if (parts.length === 1) {
    if (parts[0] === 'admin') return { role: 'admin', feature: null };
    const legacy = DASHBOARD_FEATURES.find((f) => f === parts[0]);
    if (legacy) return { role: fallbackRole, feature: legacy };
  }
  return null;
}

/** Apakah path ini bagian dari area terautentikasi (untuk redirect saat logout). */
export function isDashboardArea(pathname: string): boolean {
  return (
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/onboarding') ||
    (pathname.startsWith('/admin') && !pathname.startsWith('/admin/login')) ||
    pathname.startsWith('/maintainer') ||
    pathname.startsWith('/settings') ||
    pathname.startsWith('/notifications')
  );
}
