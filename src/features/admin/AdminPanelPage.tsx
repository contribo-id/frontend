import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { AuthUser } from '../auth/types';
import {
  DIFFICULTY_OPTIONS,
  PROJECT_CATEGORIES,
  type DifficultyLevel,
  type ProjectCategory,
} from '../projects/types';
import { api, ensureCsrfCookie, extractApiError } from '../../lib/api';
import { Link } from '../../lib/router';

interface ApiAdminProject {
  id: number;
  slug: string;
  full_name: string;
  title: string;
  summary: string;
  category: ProjectCategory;
  difficulty: DifficultyLevel;
  is_active: boolean;
  tags?: { name: string }[];
}

interface ApiProposal {
  id: number;
  name: string;
  category: ProjectCategory;
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  note: string | null;
  created_at: string;
  user?: { id: number; github_login: string } | null;
}

interface ApiReport {
  id: number;
  target_type: 'thread' | 'reply' | 'testimonial' | 'project' | 'user';
  target_id: number;
  reason: string;
  details: string | null;
  status: 'open' | 'resolved';
  resolution: string | null;
  created_at: string;
}

interface Props {
  user: AuthUser | null;
  onProjectsChanged: () => void;
}

type AdminTab = 'proposals' | 'projects' | 'reports';

/**
 * Panel Admin (`/admin`) tersambung langsung ke endpoint `/api/v1/admin/*`:
 * - Pengajuan proyek (`admin/project-proposals`)
 * - Pendaftaran repo proyek, aktivasi, & penetapan maintainer (`admin/projects`)
 * - Moderasi laporan (`admin/reports`)
 */
export default function AdminPanelPage({ user, onProjectsChanged }: Props) {
  const [tab, setTab] = useState<AdminTab>('proposals');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [proposals, setProposals] = useState<ApiProposal[]>([]);
  const [projects, setProjects] = useState<ApiAdminProject[]>([]);
  const [reports, setReports] = useState<ApiReport[]>([]);

  // Form daftarkan repo baru (`POST /api/v1/admin/projects`)
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [fullName, setFullName] = useState('contribo-id/');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('web');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');
  const [effortHours, setEffortHours] = useState('3');
  const [techStackInput, setTechStackInput] = useState('');
  const [creating, setCreating] = useState(false);

  // Input daftar maintainer per slug (dipisahkan koma, dikirim ke `PUT .../maintainers`)
  const [maintainerInput, setMaintainerInput] = useState<Record<string, string>>({});

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    try {
      const [propRes, projRes, repRes] = await Promise.all([
        api.get<{ data: ApiProposal[] }>('/api/v1/admin/project-proposals?status=pending'),
        api.get<{ data: ApiAdminProject[] }>('/api/v1/admin/projects'),
        api.get<{ data: ApiReport[] }>('/api/v1/admin/reports?status=open'),
      ]);
      setProposals(propRes.data.data ?? []);
      setProjects(projRes.data.data ?? []);
      setReports(repRes.data.data ?? []);
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal memuat data Panel Admin.') });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-slate-500">Khusus Admin</p>
        <h1 className="mt-2.5 text-2xl font-extrabold text-ink">Masuk untuk membuka Panel Admin.</h1>
        <Link
          to="/login"
          className="mt-6 inline-block rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          Masuk dengan GitHub
        </Link>
      </div>
    );
  }

  if (user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-rose-700">403 · Tidak berhak</p>
        <h1 className="mt-2.5 text-2xl font-extrabold text-ink">Halaman ini khusus untuk Admin Contribo.</h1>
        <p className="mt-2 text-sm text-slate-600">
          Akun @{user.login} tidak memiliki izin akses panel admin.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-block rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  const handleDecideProposal = async (id: number, status: 'approved' | 'rejected') => {
    setNotice(null);
    try {
      await ensureCsrfCookie();
      await api.patch(`/api/v1/admin/project-proposals/${id}`, { status });
      setProposals((prev) => prev.filter((p) => p.id !== id));
      setNotice({
        kind: 'ok',
        text:
          status === 'approved'
            ? 'Pengajuan disetujui. Lanjut daftarkan repo GitHub-nya di tab Proyek & Maintainer.'
            : 'Pengajuan proyek ditolak.',
      });
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal memproses pengajuan.') });
    }
  };

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setNotice(null);
    try {
      await ensureCsrfCookie();
      const stack = techStackInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await api.post('/api/v1/admin/projects', {
        full_name: fullName.trim(),
        title: title.trim(),
        summary: summary.trim(),
        category,
        difficulty,
        estimated_effort_hours: effortHours ? Number(effortHours) : null,
        tech_stack: stack,
      });
      setFullName('contribo-id/');
      setTitle('');
      setSummary('');
      setTechStackInput('');
      setShowCreateForm(false);
      setNotice({
        kind: 'ok',
        text: 'Proyek berhasil didaftarkan (status awal Nonaktif). Tetapkan maintainer lalu klik Aktifkan.',
      });
      await loadAll();
      onProjectsChanged();
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal mendaftarkan proyek.') });
    } finally {
      setCreating(false);
    }
  };

  const handleToggleProjectActive = async (p: ApiAdminProject) => {
    setNotice(null);
    try {
      await ensureCsrfCookie();
      const next = !p.is_active;
      await api.patch(`/api/v1/admin/projects/${encodeURIComponent(p.slug)}`, { is_active: next });
      setProjects((prev) => prev.map((row) => (row.slug === p.slug ? { ...row, is_active: next } : row)));
      onProjectsChanged();
      setNotice({
        kind: 'ok',
        text: next ? `Proyek "${p.title}" diaktifkan dan tampil di Katalog.` : `Proyek "${p.title}" dinonaktifkan.`,
      });
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal mengubah status proyek.') });
    }
  };

  const handleSetMaintainers = async (e: FormEvent, slug: string) => {
    e.preventDefault();
    const raw = maintainerInput[slug] ?? '';
    const logins = raw
      .split(',')
      .map((s) => s.trim().replace(/^@/, ''))
      .filter(Boolean);
    setNotice(null);
    try {
      await ensureCsrfCookie();
      await api.put(`/api/v1/admin/projects/${encodeURIComponent(slug)}/maintainers`, { logins });
      setMaintainerInput((prev) => ({ ...prev, [slug]: '' }));
      setNotice({
        kind: 'ok',
        text: logins.length
          ? `Maintainer proyek "${slug}" ditetapkan: ${logins.map((l) => `@${l}`).join(', ')}.`
          : `Daftar maintainer proyek "${slug}" dikosongkan.`,
      });
    } catch (err) {
      setNotice({
        kind: 'err',
        text: extractApiError(err, 'Gagal menetapkan maintainer. Pastikan username sudah pernah login ke Contribo.'),
      });
    }
  };

  const handleResolveReport = async (id: number, action: 'dismiss' | 'hide' | 'suspend') => {
    setNotice(null);
    try {
      await ensureCsrfCookie();
      await api.patch(`/api/v1/admin/reports/${id}`, { action });
      setReports((prev) => prev.filter((r) => r.id !== id));
      setNotice({ kind: 'ok', text: `Laporan #${id} diselesaikan dengan aksi: ${action}.` });
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal memproses laporan moderasi.') });
    }
  };

  const selectableCategories = PROJECT_CATEGORIES.filter(
    (c): c is { id: ProjectCategory; label: string } => c.id !== 'all',
  );
  const selectableLevels = DIFFICULTY_OPTIONS.filter(
    (d): d is { id: DifficultyLevel; label: string } => d.id !== 'all',
  );

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:py-14">
      <div className="border-b border-line pb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-600">Panel Admin</p>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
              Persetujuan proyek, maintainer, & moderasi.
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Terhubung langsung ke backend <span className="font-mono text-ink">/api/v1/admin</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAll}
            disabled={loading}
            className="rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-slate-400 disabled:opacity-50"
          >
            {loading ? 'Memuat...' : 'Muat ulang'}
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-6 text-sm font-semibold" role="tablist" aria-label="Bagian panel admin">
          {([
            ['proposals', `Pengajuan proyek (${proposals.length})`],
            ['projects', `Proyek & Maintainer (${projects.length})`],
            ['reports', `Laporan moderasi (${reports.length})`],
          ] as const).map(([id, label]) => {
            const on = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setTab(id)}
                className={`relative pb-1 transition-colors ${on ? 'text-brand-700' : 'text-slate-500 hover:text-ink'}`}
              >
                {label}
                {on && <span className="absolute inset-x-0 -bottom-6 h-0.5 bg-brand-600" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className={`enter mt-6 rounded-xl border px-4 py-3 text-xs font-semibold ${
            notice.kind === 'err'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Tab 1: Pengajuan Proyek */}
      {tab === 'proposals' && (
        <section className="mt-6">
          <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {proposals.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">Tidak ada pengajuan proyek yang menunggu persetujuan.</p>
            ) : (
              proposals.map((prop) => {
                const catLabel = PROJECT_CATEGORIES.find((c) => c.id === prop.category)?.label ?? prop.category;
                return (
                  <article key={prop.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                    <div className="max-w-2xl">
                      <p className="text-xs text-slate-500">
                        <span className="font-semibold text-ink">{catLabel}</span>
                        {prop.user?.github_login && (
                          <>
                            {' '}· diajukan oleh <span className="font-mono text-ink">@{prop.user.github_login}</span>
                          </>
                        )}
                      </p>
                      <h2 className="mt-1.5 text-base font-bold text-ink">{prop.name}</h2>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{prop.description}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => handleDecideProposal(prop.id, 'approved')}
                        className="rounded-lg bg-ink px-3.5 py-2 font-semibold text-white transition hover:bg-brand-600"
                      >
                        Setujui
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecideProposal(prop.id, 'rejected')}
                        className="rounded-lg border border-line bg-white px-3.5 py-2 font-semibold text-slate-700 transition hover:border-rose-300 hover:text-rose-700"
                      >
                        Tolak
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* Tab 2: Proyek & Maintainer */}
      {tab === 'projects' && (
        <section className="mt-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600">
              Daftarkan repo GitHub resmi di bawah org <span className="font-mono text-ink">contribo-id/</span>, tetapkan maintainer, lalu aktifkan.
            </p>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600"
            >
              {showCreateForm ? 'Tutup form' : 'Daftarkan repo proyek'}
            </button>
          </div>

          {showCreateForm && (
            <form onSubmit={handleCreateProject} className="enter grid gap-4 rounded-2xl border border-line bg-white p-6 sm:grid-cols-2">
              <div>
                <label htmlFor="adm-fullname" className="block text-xs font-semibold text-ink">
                  Repo GitHub (full_name)
                </label>
                <input
                  id="adm-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="contribo-id/nama-repo"
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 font-mono text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="adm-title" className="block text-xs font-semibold text-ink">
                  Nama tampilan proyek
                </label>
                <input
                  id="adm-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Mis. Kantin Kampus"
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="adm-summary" className="block text-xs font-semibold text-ink">
                  Ringkasan singkat
                </label>
                <input
                  id="adm-summary"
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Satu kalimat jelas tentang apa yang dikerjakan di proyek ini..."
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="adm-cat" className="block text-xs font-semibold text-ink">Bidang</label>
                <select
                  id="adm-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProjectCategory)}
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                >
                  {selectableCategories.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="adm-diff" className="block text-xs font-semibold text-ink">Level kesulitan</label>
                <select
                  id="adm-diff"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                >
                  {selectableLevels.map((d) => (
                    <option key={d.id} value={d.id}>{d.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="adm-stack" className="block text-xs font-semibold text-ink">
                  Tech stack (pisahkan koma)
                </label>
                <input
                  id="adm-stack"
                  type="text"
                  value={techStackInput}
                  onChange={(e) => setTechStackInput(e.target.value)}
                  placeholder="React, TypeScript, Tailwind"
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="adm-hours" className="block text-xs font-semibold text-ink">
                  Estimasi jam/issue
                </label>
                <input
                  id="adm-hours"
                  type="number"
                  min={1}
                  max={1000}
                  value={effortHours}
                  onChange={(e) => setEffortHours(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="rounded-lg px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-ink"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50"
                >
                  {creating ? 'Mendaftarkan...' : 'Simpan proyek'}
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {projects.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                Belum ada proyek terdaftar di database. Klik <strong>Daftarkan repo proyek</strong> di atas untuk menambahkan yang pertama.
              </p>
            ) : (
              projects.map((p) => {
                const catLabel = PROJECT_CATEGORIES.find((c) => c.id === p.category)?.label ?? p.category;
                return (
                  <div
                    key={p.slug}
                    className={`flex flex-col gap-4 p-5 transition-colors lg:flex-row lg:items-center lg:justify-between ${
                      p.is_active ? '' : 'bg-paper/80'
                    }`}
                  >
                    <div className={p.is_active ? '' : 'opacity-75'}>
                      <p className="text-xs text-slate-500">
                        <span className="font-semibold text-ink">{catLabel}</span> ·{' '}
                        <span className="font-mono">{p.full_name}</span> ·{' '}
                        <span className={p.is_active ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                          {p.is_active ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </p>
                      <Link to={`/projects/${p.slug}`} className="mt-1 inline-block text-sm font-bold text-ink hover:text-brand-600">
                        {p.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-600">{p.summary}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <form onSubmit={(e) => handleSetMaintainers(e, p.slug)} className="flex gap-1.5">
                        <input
                          type="text"
                          value={maintainerInput[p.slug] ?? ''}
                          onChange={(e) => setMaintainerInput((prev) => ({ ...prev, [p.slug]: e.target.value }))}
                          placeholder="login1, login2"
                          title="Masukkan username GitHub maintainer (pisahkan koma)"
                          className="w-40 rounded-lg border border-line bg-paper px-2.5 py-1.5 font-mono text-xs text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600"
                        >
                          Set Maintainer
                        </button>
                      </form>

                      <span className="hidden h-5 w-px bg-line sm:inline-block" aria-hidden="true" />

                      <button
                        type="button"
                        onClick={() => handleToggleProjectActive(p)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          p.is_active
                            ? 'border-rose-200 bg-rose-50/70 text-rose-700 hover:border-rose-300 hover:bg-rose-100'
                            : 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:border-emerald-300 hover:bg-emerald-100'
                        }`}
                      >
                        {p.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* Tab 3: Laporan Moderasi */}
      {tab === 'reports' && (
        <section className="mt-6">
          <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {reports.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">Tidak ada laporan moderasi yang terbuka.</p>
            ) : (
              reports.map((r) => (
                <article key={r.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="max-w-2xl">
                    <p className="text-xs text-slate-500">
                      <span className="font-mono font-semibold text-ink">{r.target_type} #{r.target_id}</span>
                    </p>
                    <h2 className="mt-1 text-sm font-bold text-ink">{r.reason}</h2>
                    {r.details && <p className="mt-1 text-sm leading-relaxed text-slate-600">{r.details}</p>}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => handleResolveReport(r.id, 'dismiss')}
                      className="rounded-lg border border-line bg-white px-3 py-1.5 font-semibold text-slate-700 hover:border-slate-400"
                    >
                      Abaikan
                    </button>
                    {r.target_type !== 'user' && (
                      <button
                        type="button"
                        onClick={() => handleResolveReport(r.id, 'hide')}
                        className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        Sembunyikan
                      </button>
                    )}
                    {r.target_type !== 'project' && (
                      <button
                        type="button"
                        onClick={() => handleResolveReport(r.id, 'suspend')}
                        className="rounded-lg bg-rose-700 px-3 py-1.5 font-semibold text-white hover:bg-rose-800"
                      >
                        Suspend
                      </button>
                    )}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}
