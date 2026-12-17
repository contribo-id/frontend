import { useEffect } from 'react';
import { navigate } from '../../lib/router';
import type { AuthUser } from './types';

interface Props {
  onRefreshMe: () => Promise<AuthUser | null>;
}

/**
 * Handler redirect setelah OAuth GitHub selesai (`/auth/callback?status=ok` atau `status=error&reason=...`).
 * Memanggil `GET /api/v1/me` untuk memuat sesi Sanctum, lalu mengarahkan ke onboarding atau dashboard.
 */
export default function AuthCallbackPage({ onRefreshMe }: Props) {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('status');
    const reason = params.get('reason');

    if (status !== 'ok') {
      navigate(reason ? `/login?reason=${encodeURIComponent(reason)}` : '/login');
      return;
    }

    let cancelled = false;
    onRefreshMe().then((me) => {
      if (cancelled) return;
      if (!me) {
        navigate('/login?reason=failed');
        return;
      }
      if (!me.onboarded) {
        navigate('/onboarding');
      } else if (me.role === 'admin') {
        navigate('/dashboard/admin');
      } else if (me.maintained_project_ids.length > 0) {
        navigate('/dashboard/user/maintainer');
      } else {
        navigate('/dashboard/user');
      }
    });

    return () => {
      cancelled = true;
    };
  }, [onRefreshMe]);

  return (
    <div className="mx-auto max-w-md px-5 py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-600">Autentikasi</p>
      <h1 className="mt-2.5 text-xl font-extrabold text-ink">Menyiapkan sesimu...</h1>
      <p className="mt-2 text-sm text-slate-600">Sedang memverifikasi akun GitHub dengan server Contribo.</p>
    </div>
  );
}
