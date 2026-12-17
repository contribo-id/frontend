import { GitHubIcon, CheckIcon } from '../landing/components/Icons';
import { API_BASE_URL } from '../../lib/api';
import { Link } from '../../lib/router';
import type { AuthUser } from './types';

interface Props {
  user: AuthUser | null;
  errorReason?: string | null;
}

const ERROR_MESSAGES: Record<string, string> = {
  denied: 'Otorisasi GitHub dibatalkan. Silakan coba masuk lagi jika ingin melanjutkan.',
  failed: 'Gagal terhubung ke GitHub OAuth. Periksa konfigurasi OAuth App di backend lalu coba lagi.',
  suspended: 'Akun ini sedang ditangguhkan oleh admin.',
  admin_password_required: 'Akun admin harus masuk menggunakan username dan password.',
};

/**
 * Halaman Masuk dengan GitHub (`/login`).
 * Mengarahkan browser langsung ke `{API}/auth/github/redirect` sesuai docs/05-API-CONTRACT.md §3.
 */
export default function LoginPage({ user, errorReason }: Props) {
  if (user) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="font-mono text-xs text-slate-500">Sudah masuk sebagai @{user.login}</p>
        <h1 className="mt-2 text-2xl font-extrabold text-ink">Halo, {user.name}.</h1>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/dashboard/user" className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600">
            Buka Dashboard
          </Link>
          <Link to={`/u/${user.login}`} className="rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-slate-400">
            Lihat Portofolio Saya
          </Link>
        </div>
      </div>
    );
  }

  const errorMessage = errorReason ? (ERROR_MESSAGES[errorReason] ?? 'Login GitHub gagal. Silakan coba lagi.') : null;
  const githubLoginUrl = new URL(`${API_BASE_URL}/auth/github/redirect`);
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    githubLoginUrl.searchParams.set('frontend_url', window.location.origin);
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-14 md:py-20">
      <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-600">Masuk ke Contribo</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Satu akun GitHub untuk klaim issue dan mencatat PR.
          </h1>
          <p className="mt-4 text-[16px] leading-relaxed text-slate-600">
            Untuk akun user, Contribo tidak membuat password terpisah. Saat kamu masuk, kami hanya membaca username, nama, dan email GitHub
            untuk menautkan Pull Request di organisasi <span className="font-mono text-sm text-ink">contribo-id</span>.
          </p>

          <ul className="mt-7 space-y-3 border-t border-line pt-6 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <CheckIcon size={16} className="mt-0.5 shrink-0 text-brand-600" />
              <span>Token OAuth GitHub tidak disimpan; sesi memakai cookie HTTP-only Sanctum.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckIcon size={16} className="mt-0.5 shrink-0 text-brand-600" />
              <span>Profil portofolio bisa disembunyikan atau diekspor kapan saja dari pengaturan akun.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckIcon size={16} className="mt-0.5 shrink-0 text-brand-600" />
              <span>Kamu tetap menulis kode dan membuka PR langsung di GitHub seperti biasa.</span>
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-line bg-white p-6 sm:p-8">
          <h2 className="text-lg font-bold text-ink">Lanjutkan dengan GitHub</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            Kamu akan diarahkan ke GitHub untuk memberi izin baca profil, lalu kembali otomatis ke Contribo.
          </p>

          {errorMessage && (
            <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
              {errorMessage}
            </div>
          )}

          <a
            href={githubLoginUrl.toString()}
            className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-lg bg-ink px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            <GitHubIcon size={17} /> Masuk dengan GitHub
          </a>

          <p className="mt-4 text-center text-xs text-slate-500">
            Hanya ingin melihat dulu?{' '}
            <Link to="/projects" className="font-semibold text-ink hover:text-brand-600">
              Jelajahi katalog proyek
            </Link>
          </p>
          <p className="mt-3 text-center text-xs text-slate-500">
            Admin?{' '}
            <Link to="/admin/login" className="font-semibold text-ink hover:text-brand-600">
              Masuk dengan username dan password
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
