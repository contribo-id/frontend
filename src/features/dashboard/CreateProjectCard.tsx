import { useState, type FormEvent } from 'react';
import type { AuthUser } from '../auth/types';
import { API_BASE_URL, api, ensureCsrfCookie, extractApiError } from '../../lib/api';
import {
  DIFFICULTY_LABEL,
  PROJECT_CATEGORIES,
  type DifficultyLevel,
  type ProjectCategory,
} from '../projects/types';

const INPUT =
  'mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none';

/** Status repo dari `POST /api/v1/projects` dan `POST /api/v1/projects/{slug}/check-repo`. */
interface RepoStatus {
  repo_exists: boolean;
  repo_url: string;
  app_installed: boolean;
  install_url: string | null;
}

interface CreatedProject extends RepoStatus {
  slug: string;
  full_name: string;
  readme_written?: boolean;
}

/** Alamat login GitHub; dipakai juga untuk meminta izin membuat repo (scope public_repo). */
function githubAuthorizeUrl(): string {
  const url = new URL(`${API_BASE_URL}/auth/github/redirect`);
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    url.searchParams.set('frontend_url', window.location.origin);
  }
  return url.toString();
}

/**
 * Form buat project (`POST /api/v1/projects`). Repo publik dibuat otomatis di akun GitHub user
 * dan ringkasan menjadi README-nya. Project mulai nonaktif sampai admin mengaktifkannya;
 * pembuat otomatis menjadi maintainer. Tombol "Cek repo" memastikan repo ada dan GitHub App terpasang.
 */
export function CreateProjectCard({ user }: { user: AuthUser }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('web');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');
  const [techStack, setTechStack] = useState('');
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [created, setCreated] = useState<CreatedProject | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const categories = PROJECT_CATEGORIES.filter((c): c is { id: ProjectCategory; label: string } => c.id !== 'all');
  const needsGithubAccess = !user.github_repo_access;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await ensureCsrfCookie();
      const res = await api.post<{ data: CreatedProject }>('/api/v1/projects', {
        title: title.trim(),
        summary: summary.trim(),
        category,
        difficulty,
        tech_stack: techStack.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setCreated(res.data.data);
      setTitle('');
      setSummary('');
      setTechStack('');
      setOpen(false);
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal membuat project.') });
    } finally {
      setSaving(false);
    }
  };

  const checkRepo = async () => {
    if (!created) return;
    setChecking(true);
    setNotice(null);
    try {
      await ensureCsrfCookie();
      const res = await api.post<{ data: RepoStatus }>(`/api/v1/projects/${encodeURIComponent(created.slug)}/check-repo`);
      setCreated({ ...created, ...res.data.data });
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal mengecek repo.') });
    } finally {
      setChecking(false);
    }
  };

  return (
    <section aria-labelledby="create-project-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="create-project-heading" className="text-lg font-extrabold text-ink">
          Buat project
        </h2>
        {!needsGithubAccess && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg bg-ink px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            {open ? 'Tutup form' : 'Tambah project'}
          </button>
        )}
      </div>
      <p className="mt-1 text-sm text-slate-600">
        Isi nama dan ringkasan, repo GitHub publik dibuat otomatis di akun Anda dan ringkasan jadi README-nya. Project tampil di
        katalog setelah admin mengaktifkannya.
      </p>

      {needsGithubAccess && (
        <div className="mt-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-semibold">Izinkan Contribo membuat repo di akun GitHub Anda.</p>
          <p className="mt-1 text-xs">
            Contribo hanya meminta izin repo publik. Anda akan diarahkan ke GitHub lalu kembali ke sini.
          </p>
          <a
            href={githubAuthorizeUrl()}
            className="mt-3 inline-block rounded-lg bg-ink px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            Izinkan akses GitHub
          </a>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className={`mt-3 rounded-xl border px-4 py-3 text-xs font-semibold ${
            notice.kind === 'ok' ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-rose-300 bg-rose-50 text-rose-900'
          }`}
        >
          {notice.text}
        </div>
      )}

      {created && (
        <div className="enter mt-4 rounded-2xl border border-line bg-white p-5 text-sm">
          <p className="font-bold text-ink">
            Repo dibuat:{' '}
            <a href={created.repo_url} target="_blank" rel="noreferrer" className="font-mono text-brand-700 hover:underline">
              {created.full_name}
            </a>
          </p>
          <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
            <li>{created.repo_exists ? '✅ Repo ada di GitHub.' : '⚠️ Repo belum terbaca di GitHub. Tunggu sebentar lalu cek ulang.'}</li>
            {created.readme_written === false && <li>⚠️ README belum tertulis; tambahkan manual di repo.</li>}
            <li>
              {created.app_installed
                ? '✅ GitHub App Contribo sudah terpasang, issue dan PR akan tersinkron otomatis.'
                : '⚠️ GitHub App Contribo belum terpasang di repo ini, jadi issue dan PR belum tersinkron otomatis.'}
            </li>
            <li>Menunggu admin mengaktifkan project ini agar tampil di katalog.</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            {!created.app_installed && created.install_url && (
              <a
                href={created.install_url}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-600"
              >
                Pasang GitHub App
              </a>
            )}
            <button
              type="button"
              onClick={checkRepo}
              disabled={checking}
              className="rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-slate-400 disabled:opacity-60"
            >
              {checking ? 'Mengecek...' : 'Cek repo'}
            </button>
          </div>
        </div>
      )}

      {open && !needsGithubAccess && (
        <form onSubmit={submit} className="enter mt-4 grid gap-4 rounded-2xl border border-line bg-white p-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="cp-title" className="block text-xs font-semibold text-ink">Nama project</label>
            <input id="cp-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} minLength={3} maxLength={100} placeholder="Mis. Herbal App" className={INPUT} required />
            <p className="mt-1 text-[11px] text-slate-500">Nama ini jadi nama repo GitHub Anda (huruf kecil, spasi menjadi tanda hubung).</p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="cp-summary" className="block text-xs font-semibold text-ink">Ringkasan (jadi README repo)</label>
            <textarea id="cp-summary" value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={300} rows={3} className={INPUT} required />
          </div>
          <div>
            <label htmlFor="cp-cat" className="block text-xs font-semibold text-ink">Bidang</label>
            <select id="cp-cat" value={category} onChange={(e) => setCategory(e.target.value as ProjectCategory)} className={INPUT}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cp-diff" className="block text-xs font-semibold text-ink">Tingkat kesulitan</label>
            <select id="cp-diff" value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)} className={INPUT}>
              {(Object.keys(DIFFICULTY_LABEL) as DifficultyLevel[]).map((d) => (
                <option key={d} value={d}>{DIFFICULTY_LABEL[d]}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="cp-stack" className="block text-xs font-semibold text-ink">Tech stack (pisahkan koma)</label>
            <input id="cp-stack" type="text" value={techStack} onChange={(e) => setTechStack(e.target.value)} placeholder="React, Laravel" className={INPUT} />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={saving} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:opacity-60">
              {saving ? 'Membuat repo...' : 'Buat project & repo'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
