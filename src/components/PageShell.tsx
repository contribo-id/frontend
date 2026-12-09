import type { ReactNode } from 'react';
import type { AuthUser } from '../features/auth/types';
import AppShell from './AppShell';
import DashboardShell from './DashboardShell';

interface Props {
  user: AuthUser | null;
  /** false selama `GET /api/v1/me` pertama belum selesai. */
  authReady: boolean;
  onLogout: () => void;
  children: ReactNode;
}

/**
 * Memilih kerangka halaman berdasarkan status login:
 * - Pengguna yang sudah login → DashboardShell (sidebar kiri), termasuk yang belum onboarding.
 * - Tamu → AppShell (navbar atas + footer).
 * Halaman login, callback, dan /onboarding tidak memakai komponen ini (selalu AppShell).
 * Selama sesi belum diperiksa, tampilkan layar kosong supaya tidak berkedip
 * dari navbar tamu ke sidebar saat halaman dimuat ulang.
 */
export default function PageShell({ user, authReady, onLogout, children }: Props) {
  if (!authReady) {
    return <div className="min-h-screen bg-paper" aria-busy="true" />;
  }
  if (user) {
    return (
      <DashboardShell user={user} onLogout={onLogout}>
        {children}
      </DashboardShell>
    );
  }
  return (
    <AppShell user={user} onLogout={onLogout}>
      {children}
    </AppShell>
  );
}
