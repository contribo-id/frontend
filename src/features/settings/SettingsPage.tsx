import { useEffect, useState, type FormEvent } from 'react';
import type { AuthUser } from '../auth/types';
import { DIFFICULTY_LABEL, PROJECT_CATEGORIES } from '../projects/types';
import { API_BASE_URL, api, extractApiError } from '../../lib/api';
import { Link } from '../../lib/router';

interface Props {
  user: AuthUser | null;
  onUpdateAccount: (patch: Pick<AuthUser, 'profile_public' | 'cv_url'>) => Promise<void>;
  onDeleteAccount: (confirmLogin: string) => Promise<void>;
}

/**
 * Halaman Pengaturan Akun, Ekspor Data & Hapus Akun (`/settings`).
 * Selaras dengan PRD F11 (UU PDP No. 27/2022) dan API Contract:
 * `PATCH /api/v1/me`, `GET /api/v1/me/export`, dan `DELETE /api/v1/me` (`confirm_login`).
 */
export default function SettingsPage({
  user,
  onUpdateAccount,
  onDeleteAccount,
}: Props) {
  const [profilePublic, setProfilePublic] = useState(user?.profile_public ?? true);
  const [cvUrl, setCvUrl] = useState(user?.cv_url ?? '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [confirmLogin, setConfirmLogin] = useState('');
  const [githubStats, setGithubStats] = useState<Record<string, unknown> | null>(null);
  const [githubError, setGithubError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    api
      .get<{ data: Record<string, unknown> }>('/api/v1/me/github')
      .then((res) => setGithubStats(res.data.data ?? {}))
      .catch((err) => setGithubError(extractApiError(err, 'Statistik GitHub belum dapat dimuat.')));
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-slate-500">Perlu masuk</p>
        <h1 className="mt-2.5 text-2xl font-extrabold text-ink">Masuk untuk membuka Pengaturan Akun.</h1>
        <Link
          to="/login"
          className="mt-6 inline-block rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          Masuk dengan GitHub
        </Link>
      </div>
    );
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorNotice(null);
    try {
      await onUpdateAccount({
        profile_public: profilePublic,
        cv_url: cvUrl.trim() || undefined,
      });
      setSavedNotice('Pengaturan profil dan privasi tersimpan.');
      window.setTimeout(() => setSavedNotice(null), 2500);
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setErrorNotice(null);
    try {
      await onDeleteAccount(confirmLogin.trim());
    } catch (err) {
      setErrorNotice(err instanceof Error ? err.message : 'Gagal menghapus akun.');
      setDeleting(false);
    }
  };

  const canDelete = confirmLogin.trim() === user.login;

  const areaLabels = user.areas
    .map((a) => PROJECT_CATEGORIES.find((c) => c.id === a)?.label)
    .filter(Boolean)
    .join(', ');

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 md:py-14">
      <div className="border-b border-line pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-600">Pengaturan akun</p>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          Privasi, data pribadi, & akun.
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Masuk sebagai <span className="font-mono text-ink">@{user.login}</span> · Bidang {areaLabels} · Level{' '}
          {DIFFICULTY_LABEL[user.level]}.{' '}
          <Link to="/onboarding" className="font-semibold text-brand-600 hover:underline">
            Ubah bidang & level
          </Link>
        </p>
      </div>

      {/* 1. Profil Publik & Tautan CV */}
      <form onSubmit={handleSave} className="mt-8 rounded-2xl border border-line bg-white p-6">
        <h2 className="text-base font-bold text-ink">Portofolio & CV</h2>
        <p className="mt-1 text-xs text-slate-500">
          Atur apakah halaman <span className="font-mono text-ink">contribo.id/u/{user.login}</span> dapat dibuka publik oleh rekruter.
        </p>

        <div className="mt-5 space-y-4">
          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-line bg-paper p-4">
            <div>
              <p className="text-sm font-semibold text-ink">Tampilkan profil portofolio ke publik</p>
              <p className="mt-0.5 text-xs text-slate-600">
                Jika dimatikan, URL profil publikmu akan menampilkan 404 bagi pengunjung lain.
              </p>
            </div>
            <input
              type="checkbox"
              checked={profilePublic}
              onChange={(e) => setProfilePublic(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 rounded accent-brand-600"
            />
          </label>

          <div>
            <label htmlFor="cv-url" className="block text-xs font-semibold text-ink">
              Tautan CV (opsional)
            </label>
            <input
              id="cv-url"
              type="url"
              value={cvUrl}
              onChange={(e) => setCvUrl(e.target.value)}
              placeholder="https://drive.google.com/... atau https://domainmu.id/cv.pdf"
              className="mt-1.5 w-full rounded-lg border border-line bg-paper px-3.5 py-2 text-sm text-ink placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
          <span className={`text-xs font-medium ${errorNotice ? 'text-rose-700' : 'text-emerald-700'}`} role="status">
            {errorNotice ?? savedNotice ?? ''}
          </span>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan perubahan'}
          </button>
        </div>
      </form>

      {/* 2. Statistik GitHub */}
      <section className="mt-6 rounded-2xl border border-line bg-white p-6">
        <h2 className="text-base font-bold text-ink">Statistik profil GitHub</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Data sinkron dari API GitHub yang terhubung ke akun Contribo.
        </p>
        {githubError ? (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">{githubError}</p>
        ) : !githubStats ? (
          <p className="mt-4 text-xs text-slate-500">Memuat statistik GitHub...</p>
        ) : (
          <dl className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              ['Repositori', githubStats.public_repos ?? githubStats.repositories],
              ['Kontributor', githubStats.contributions ?? githubStats.contribution_count],
              ['Pengikut', githubStats.followers],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-xl border border-line bg-paper p-4">
                <dt className="font-mono text-[10px] uppercase text-slate-500">{String(label)}</dt>
                <dd className="mt-1 text-xl font-extrabold text-ink">{typeof value === 'number' ? value.toLocaleString('id-ID') : value ? String(value) : '-'}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {/* 3. Ekspor Data Pribadi */}
      <section className="mt-6 rounded-2xl border border-line bg-white p-6">
        <h2 className="text-base font-bold text-ink">Ekspor data pribadi</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Unduh salinan data akun, preferensi bidang, klaim aktif, dan catatan portofoliomu dalam format JSON.
        </p>

        <div className="mt-4">
          <a
            href={`${API_BASE_URL}/api/v1/me/export`}
            className="inline-block rounded-lg border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink transition hover:border-slate-400"
          >
            Unduh JSON data saya
          </a>
        </div>
      </section>

      {/* 3. Hapus Akun (selaras UU PDP) */}
      <section className="mt-6 rounded-2xl border border-rose-200 bg-white p-6">
        <h2 className="text-base font-bold text-rose-800">Hapus akun</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Permintaan penghapusan akun diproses maksimal 7 hari (selaras UU PDP No. 27/2022). Riwayat Pull Request asli di GitHub tetap berada di GitHub.
        </p>

        <div className="mt-4">
          <label htmlFor="confirm-login" className="block text-xs font-semibold text-ink">
            Ketik <span className="font-mono text-rose-700">{user.login}</span> untuk konfirmasi:
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id="confirm-login"
              type="text"
              value={confirmLogin}
              onChange={(e) => setConfirmLogin(e.target.value)}
              placeholder={user.login}
              className="flex-1 rounded-lg border border-line bg-paper px-3.5 py-2 font-mono text-sm text-ink focus:border-rose-400 focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              disabled={!canDelete || deleting}
              onClick={handleDelete}
              className="rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {deleting ? 'Menghapus...' : 'Hapus akun permanen'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
