import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { AuthUser } from '../auth/types';
import { CheckIcon, GitHubIcon, PullRequestIcon } from '../landing/components/Icons';
import {
  DIFFICULTY_OPTIONS,
  PROJECT_CATEGORIES,
  type DifficultyLevel,
  type ProjectCategory,
  type ProjectRecord,
} from '../projects/types';
import { api, ensureCsrfCookie, extractApiError, fetchAllPages } from '../../lib/api';
import { Link } from '../../lib/router';

interface ApiMaintainerPr {
  id: number;
  project: string;
  number: number;
  title: string;
  url: string;
  author_login: string;
  state: 'open' | 'merged' | 'closed';
  review_state: string | null;
  verification_status: 'pending' | 'valid' | 'invalid';
  waiting_hours: number | null;
}

interface Props {
  user: AuthUser | null;
  projects: ProjectRecord[];
}

const SLA_HOURS = 72;

/**
 * Dashboard Maintainer (`/maintainer`) tersambung langsung ke backend:
 * - `GET /api/v1/maintainer/pull-requests?state=open|merged`
 * - `POST /api/v1/maintainer/pull-requests/{id}/verification`
 * - `POST /api/v1/maintainer/projects/{slug}/sync`
 * - `POST /api/v1/project-proposals`
 */
export default function MaintainerDashboardPage({ user, projects }: Props) {
  const [stateFilter, setStateFilter] = useState<'open' | 'merged' | 'closed'>('open');
  const [queue, setQueue] = useState<ApiMaintainerPr[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [syncSlug, setSyncSlug] = useState<string>('');

  const [propName, setPropName] = useState('');
  const [propCategory, setPropCategory] = useState<ProjectCategory>('web');
  const [propDesc, setPropDesc] = useState('');
  const [submittingProp, setSubmittingProp] = useState(false);

  // Edit info proyek (`PATCH /api/v1/maintainer/projects/{slug}` & `PUT .../members`)
  const [mentoringHours, setMentoringHours] = useState('');
  const [officeHours, setOfficeHours] = useState('');
  const [teamMembers, setTeamMembers] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);

  // Metadata proyek. Field kosong tidak dikirim, jadi perubahan bisa dicicil.
  const [projectSummary, setProjectSummary] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [projectDifficulty, setProjectDifficulty] = useState<DifficultyLevel | ''>('');
  const [projectEffort, setProjectEffort] = useState('');
  const [projectStack, setProjectStack] = useState('');
  const [projectContributingUrl, setProjectContributingUrl] = useState('');
  const [projectChatPlatform, setProjectChatPlatform] = useState('');
  const [projectChatUrl, setProjectChatUrl] = useState('');
  const [projectSteps, setProjectSteps] = useState('');

  // Tulis rekomendasi maintainer (`POST /api/v1/users/{login}/testimonials`)
  const [recLogin, setRecLogin] = useState('');
  const [recBody, setRecBody] = useState('');
  const [recIsRecommendation, setRecIsRecommendation] = useState(true);
  const [savingRec, setSavingRec] = useState(false);

  const loadQueue = useCallback(async () => {
    if (!user || (user.maintained_project_ids.length === 0 && user.role !== 'admin')) return;
    setLoading(true);
    try {
      const { rows } = await fetchAllPages<ApiMaintainerPr>('/api/v1/maintainer/pull-requests', { state: stateFilter });
      setQueue(rows);
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal memuat antrean Pull Request.') });
    } finally {
      setLoading(false);
    }
  }, [user, stateFilter]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  useEffect(() => {
    if (!syncSlug && projects.length > 0) {
      setSyncSlug(projects[0].slug);
    }
  }, [projects, syncSlug]);

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-slate-500">Khusus Maintainer</p>
        <h1 className="mt-2.5 text-2xl font-extrabold text-ink">Masuk untuk membuka Dashboard Maintainer.</h1>
        <Link
          to="/login"
          className="mt-6 inline-block rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          Masuk dengan GitHub
        </Link>
      </div>
    );
  }

  if (user.maintained_project_ids.length === 0 && user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-rose-700">403 · Tidak berhak</p>
        <h1 className="mt-2.5 text-2xl font-extrabold text-ink">Halaman ini khusus untuk Maintainer proyek.</h1>
        <p className="mt-2 text-sm text-slate-600">
          Akun @{user.login} saat ini masuk sebagai kontributor.
        </p>
        <Link
          to="/dashboard/user"
          className="mt-6 inline-block rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  const overdueCount = queue.filter((pr) => pr.state === 'open' && (pr.waiting_hours ?? 0) > SLA_HOURS).length;
  const pendingVerificationCount = queue.filter((pr) => pr.state === 'merged' && pr.verification_status === 'pending').length;

  const handleDecision = async (id: number, decision: 'valid' | 'invalid' | 'reset') => {
    setNotice(null);
    try {
      await ensureCsrfCookie();
      const res = await api.post<{ data: ApiMaintainerPr }>(`/api/v1/maintainer/pull-requests/${id}/verification`, {
        decision,
      });
      setQueue((prev) => prev.map((pr) => (pr.id === id ? res.data.data : pr)));
      setNotice({ kind: 'ok', text: `Status verifikasi PR #${res.data.data.number} diperbarui (${decision}).` });
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal memperbarui verifikasi PR.') });
    }
  };

  const handleSync = async () => {
    if (!syncSlug) return;
    setNotice(null);
    try {
      await ensureCsrfCookie();
      await api.post(`/api/v1/maintainer/projects/${encodeURIComponent(syncSlug)}/sync`);
      setNotice({ kind: 'ok', text: `Sinkronisasi GitHub untuk "${syncSlug}" masuk antrean queue.` });
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal memicu sinkronisasi GitHub.') });
    }
  };

  const handleProposalSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const name = propName.trim();
    const description = propDesc.trim();
    if (!name || !description) return;
    setSubmittingProp(true);
    setNotice(null);
    try {
      await ensureCsrfCookie();
      await api.post('/api/v1/project-proposals', {
        name,
        category: propCategory,
        description,
      });
      setPropName('');
      setPropDesc('');
      setNotice({ kind: 'ok', text: `Pengajuan proyek "${name}" berhasil dikirim ke Admin.` });
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal mengirim pengajuan proyek.') });
    } finally {
      setSubmittingProp(false);
    }
  };

  const handleSaveProjectMeta = async (e: FormEvent) => {
    e.preventDefault();
    if (!syncSlug) return;
    setSavingMeta(true);
    setNotice(null);
    try {
      await ensureCsrfCookie();
      const payload: Record<string, unknown> = {};
      if (projectSummary.trim()) payload.summary = projectSummary.trim();
      if (projectDescription.trim()) payload.description = projectDescription.trim();
      if (projectDifficulty) payload.difficulty = projectDifficulty;
      if (projectEffort.trim()) payload.estimated_effort_hours = Number(projectEffort);
      if (projectStack.trim()) {
        payload.tech_stack = projectStack.split(',').map((s) => s.trim()).filter(Boolean);
      }
      if (projectContributingUrl.trim()) payload.contributing_url = projectContributingUrl.trim();
      if (projectChatPlatform.trim()) payload.chat_platform = projectChatPlatform.trim();
      if (projectChatUrl.trim()) payload.chat_url = projectChatUrl.trim();
      if (projectSteps.trim()) {
        payload.contribution_steps = projectSteps
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      if (mentoringHours.trim()) payload.mentoring_hours = mentoringHours.trim();
      if (officeHours.trim()) payload.office_hours = officeHours.trim();
      if (Object.keys(payload).length > 0) {
        await api.patch(`/api/v1/maintainer/projects/${encodeURIComponent(syncSlug)}`, payload);
      }
      if (teamMembers.trim()) {
        const logins = teamMembers
          .split(',')
          .map((s) => s.trim().replace(/^@/, ''))
          .filter(Boolean);
        await api.put(`/api/v1/maintainer/projects/${encodeURIComponent(syncSlug)}/members`, { logins });
      }
      setNotice({ kind: 'ok', text: `Info mentoring & tim proyek "${syncSlug}" diperbarui.` });
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal memperbarui info proyek.') });
    } finally {
      setSavingMeta(false);
    }
  };

  const handleSubmitRecommendation = async (e: FormEvent) => {
    e.preventDefault();
    const login = recLogin.trim().replace(/^@/, '');
    if (!login || !syncSlug || recBody.trim().length < 20) return;
    setSavingRec(true);
    setNotice(null);
    try {
      await ensureCsrfCookie();
      await api.post(`/api/v1/users/${encodeURIComponent(login)}/testimonials`, {
        project: syncSlug,
        body: recBody.trim(),
        is_recommendation: recIsRecommendation,
      });
      setRecLogin('');
      setRecBody('');
      setNotice({ kind: 'ok', text: `Rekomendasi untuk @${login} berhasil disimpan ke portofolionya.` });
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal menyimpan rekomendasi.') });
    } finally {
      setSavingRec(false);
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
      <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-600">Dashboard Maintainer</p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Antrean review & verifikasi PR.
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review kode dilakukan di GitHub. Di sini kamu memantau umur PR (target SLA ≤{SLA_HOURS} jam) dan memberi label{' '}
            <span className="font-mono text-ink">contribo:valid</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {projects.length > 0 && (
            <select
              aria-label="Pilih proyek untuk sinkronisasi GitHub"
              value={syncSlug}
              onChange={(e) => setSyncSlug(e.target.value)}
              className="rounded-lg border border-line bg-white px-2.5 py-2 font-mono text-xs text-ink"
            >
              {projects.map((p) => (
                <option key={p.slug} value={p.slug}>{p.slug}</option>
              ))}
            </select>
          )}
          <button
            type="button"
            disabled={!syncSlug}
            onClick={handleSync}
            className="rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-slate-400 disabled:opacity-40"
          >
            Sinkron GitHub
          </button>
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

      {/* Ringkasan */}
      <dl className="mt-6 grid grid-cols-3 gap-6 rounded-2xl border border-line bg-white p-5">
        <div>
          <dt className="text-xs font-medium text-slate-500">Melewati SLA (&gt;72 jam)</dt>
          <dd className={`mt-1 font-mono text-2xl font-bold ${overdueCount > 0 ? 'text-rose-700' : 'text-ink'}`}>
            {overdueCount}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">Menunggu verifikasi</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-ink">{pendingVerificationCount}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium text-slate-500">PR di tab ini</dt>
          <dd className="mt-1 font-mono text-2xl font-bold text-brand-600">{queue.length}</dd>
        </div>
      </dl>

      {/* Layout utama */}
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <section aria-labelledby="queue-heading">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="queue-heading" className="text-lg font-extrabold text-ink">
                Antrean Pull Request
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Diurutkan dari yang paling lama menunggu.</p>
            </div>

            <div className="inline-flex rounded-lg border border-line bg-white p-0.5 text-xs font-semibold" role="group" aria-label="Filter status PR">
              {([
                ['open', 'Terbuka'],
                ['merged', 'Merged'],
                ['closed', 'Ditutup'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStateFilter(id)}
                  className={`rounded-md px-3 py-1 transition ${
                    stateFilter === id ? 'bg-ink text-white' : 'text-slate-600 hover:text-ink'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {loading ? (
              <p className="p-8 text-center text-sm text-slate-500">Memuat antrean PR...</p>
            ) : queue.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                Belum ada Pull Request berstatus <strong>{stateFilter === 'open' ? 'Terbuka' : 'Merged'}</strong> pada proyek yang kamu kelola.
              </p>
            ) : (
              queue.map((pr) => {
                const hours = pr.waiting_hours ?? 0;
                const isOverdue = pr.state === 'open' && hours > SLA_HOURS;
                const isOwnPr = pr.author_login === user.login;

                return (
                  <article key={pr.id} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <Link to={`/projects/${pr.project}`} className="font-mono font-semibold text-ink hover:text-brand-600">
                          {pr.project}
                        </Link>
                        <span>·</span>
                        <span>oleh @{pr.author_login}</span>
                        <span>·</span>
                        <span className={pr.state === 'merged' ? 'font-semibold text-brand-700' : 'text-slate-600'}>
                          {pr.state === 'merged' ? 'Merged' : 'Terbuka'}
                        </span>
                      </p>
                      {pr.waiting_hours !== null && (
                        <span className={`font-mono text-xs font-semibold ${isOverdue ? 'text-rose-700' : 'text-slate-500'}`}>
                          {pr.waiting_hours} jam {isOverdue ? '· lewat SLA' : ''}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 flex items-start gap-2 text-sm font-bold text-ink">
                      <PullRequestIcon size={16} className="mt-0.5 shrink-0 text-slate-500" />
                      <span>
                        {pr.title} <span className="font-mono text-xs font-normal text-slate-400">#{pr.number}</span>
                      </span>
                    </h3>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pl-6 text-xs">
                      <a
                        href={pr.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-ink"
                      >
                        <GitHubIcon size={14} /> Review di GitHub
                      </a>

                      {pr.state === 'open' ? (
                        <span className="font-mono text-[11px] text-slate-500">
                          Merge di GitHub dulu sebelum verifikasi
                        </span>
                      ) : isOwnPr ? (
                        <span className="font-mono text-[11px] text-slate-500">
                          PR milikmu sendiri · verifikasi oleh maintainer lain
                        </span>
                      ) : pr.verification_status === 'pending' ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDecision(pr.id, 'valid')}
                            className="inline-flex items-center gap-1 rounded-lg bg-ink px-3 py-1.5 font-semibold text-white transition hover:bg-brand-600"
                          >
                            <CheckIcon size={13} /> Tandai valid
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDecision(pr.id, 'invalid')}
                            className="rounded-lg border border-line bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:border-rose-300 hover:text-rose-700"
                          >
                            Invalid
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-mono font-semibold ${
                              pr.verification_status === 'valid' ? 'text-brand-700' : 'text-rose-700'
                            }`}
                          >
                            {pr.verification_status === 'valid' ? 'contribo:valid' : 'contribo:invalid'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDecision(pr.id, 'reset')}
                            className="font-semibold text-slate-500 hover:text-ink"
                          >
                            Reset
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* Sidebar kanan: Pengajuan proyek, Edit info proyek, & Rekomendasi */}
        <aside className="space-y-5">
          <div className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-bold text-ink">Ajukan proyek baru</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Proyek yang disetujui admin akan dibuatkan repositori resmi di organisasi <span className="font-mono text-ink">contribo-id</span>.
            </p>

            <form onSubmit={handleProposalSubmit} className="mt-4 space-y-3">
              <div>
                <label htmlFor="prop-name" className="block text-xs font-semibold text-ink">Nama slug proyek (huruf kecil & tanda hubung)</label>
                <input
                  id="prop-name"
                  type="text"
                  value={propName}
                  onChange={(e) => setPropName(e.target.value)}
                  placeholder="perpustakaan-kampus"
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 font-mono text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="prop-cat" className="block text-xs font-semibold text-ink">Bidang</label>
                <select
                  id="prop-cat"
                  value={propCategory}
                  onChange={(e) => setPropCategory(e.target.value as ProjectCategory)}
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm font-medium text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                >
                  {selectableCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="prop-desc" className="block text-xs font-semibold text-ink">Deskripsi & rencana issue pemula</label>
                <textarea
                  id="prop-desc"
                  rows={3}
                  value={propDesc}
                  onChange={(e) => setPropDesc(e.target.value)}
                  placeholder="Jelaskan masalah yang diselesaikan dan contoh good first issue..."
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submittingProp}
                className="w-full rounded-lg bg-ink px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50"
              >
                {submittingProp ? 'Mengirim...' : 'Kirim pengajuan proyek'}
              </button>
            </form>
          </div>

          {/* Edit jadwal mentoring & anggota tim */}
          <div className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-bold text-ink">Info mentoring & tim</h2>
            <p className="mt-1 text-xs text-slate-500">
              Berlaku untuk proyek terpilih: <span className="font-mono text-ink">{syncSlug || '-'}</span>
            </p>
            <form onSubmit={handleSaveProjectMeta} className="mt-4 space-y-3">
              <details className="rounded-lg border border-line bg-paper/60 px-3 py-2">
                <summary className="cursor-pointer text-xs font-semibold text-ink">Metadata proyek (opsional)</summary>
                <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                  Isi hanya yang ingin diubah. Field kosong tidak dikirim ke API.
                </p>
                <div className="mt-3 space-y-3">
                  <div>
                    <label htmlFor="mnt-summary" className="block text-xs font-semibold text-ink">Ringkasan</label>
                    <input
                      id="mnt-summary"
                      type="text"
                      value={projectSummary}
                      onChange={(e) => setProjectSummary(e.target.value)}
                      maxLength={300}
                      className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="mnt-description" className="block text-xs font-semibold text-ink">Deskripsi</label>
                    <textarea
                      id="mnt-description"
                      rows={3}
                      value={projectDescription}
                      onChange={(e) => setProjectDescription(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="mnt-difficulty" className="block text-xs font-semibold text-ink">Kesulitan</label>
                      <select
                        id="mnt-difficulty"
                        value={projectDifficulty}
                        onChange={(e) => setProjectDifficulty(e.target.value as DifficultyLevel | '')}
                        className="mt-1 w-full rounded-lg border border-line bg-white px-2 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none"
                      >
                        <option value="">Tidak diubah</option>
                        {selectableLevels.map((d) => (
                          <option key={d.id} value={d.id}>{d.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="mnt-effort" className="block text-xs font-semibold text-ink">Jam/issue</label>
                      <input
                        id="mnt-effort"
                        type="number"
                        min={1}
                        max={1000}
                        value={projectEffort}
                        onChange={(e) => setProjectEffort(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-line bg-white px-2 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="mnt-stack" className="block text-xs font-semibold text-ink">Tech stack (pisahkan koma)</label>
                    <input
                      id="mnt-stack"
                      type="text"
                      value={projectStack}
                      onChange={(e) => setProjectStack(e.target.value)}
                      placeholder="React, TypeScript"
                      className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="mnt-contributing" className="block text-xs font-semibold text-ink">URL panduan kontribusi</label>
                    <input
                      id="mnt-contributing"
                      type="url"
                      value={projectContributingUrl}
                      onChange={(e) => setProjectContributingUrl(e.target.value)}
                      placeholder="https://github.com/..."
                      className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="mnt-chat-platform" className="block text-xs font-semibold text-ink">Kanal chat</label>
                      <input
                        id="mnt-chat-platform"
                        type="text"
                        value={projectChatPlatform}
                        onChange={(e) => setProjectChatPlatform(e.target.value)}
                        placeholder="GitHub Discussions"
                        className="mt-1 w-full rounded-lg border border-line bg-white px-2 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="mnt-chat-url" className="block text-xs font-semibold text-ink">URL chat</label>
                      <input
                        id="mnt-chat-url"
                        type="url"
                        value={projectChatUrl}
                        onChange={(e) => setProjectChatUrl(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-line bg-white px-2 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="mnt-steps" className="block text-xs font-semibold text-ink">Langkah kontribusi (satu per baris)</label>
                    <textarea
                      id="mnt-steps"
                      rows={3}
                      value={projectSteps}
                      onChange={(e) => setProjectSteps(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>
              </details>

              <div>
                <label htmlFor="mnt-hours" className="block text-xs font-semibold text-ink">Jam mentoring</label>
                <input
                  id="mnt-hours"
                  type="text"
                  value={mentoringHours}
                  onChange={(e) => setMentoringHours(e.target.value)}
                  placeholder="Selasa & Kamis, 19.30–21.00 WIB"
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-xs text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="mnt-office" className="block text-xs font-semibold text-ink">Office hours</label>
                <input
                  id="mnt-office"
                  type="text"
                  value={officeHours}
                  onChange={(e) => setOfficeHours(e.target.value)}
                  placeholder="Sabtu, 10.00 WIB (GitHub Discussions)"
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-xs text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="mnt-members" className="block text-xs font-semibold text-ink">Anggota tim Kanban (pisahkan koma)</label>
                <input
                  id="mnt-members"
                  type="text"
                  value={teamMembers}
                  onChange={(e) => setTeamMembers(e.target.value)}
                  placeholder="login1, login2"
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 font-mono text-xs text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingMeta || !syncSlug}
                className="w-full rounded-lg border border-line bg-paper px-4 py-2 text-xs font-semibold text-ink transition hover:border-slate-400 disabled:opacity-40"
              >
                {savingMeta ? 'Menyimpan...' : 'Simpan info proyek'}
              </button>
            </form>
          </div>

          {/* Tulis rekomendasi kontributor */}
          <div className="rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-bold text-ink">Tulis rekomendasi kontributor</h2>
            <p className="mt-1 text-xs text-slate-500">
              Hanya untuk kontributor yang sudah punya PR terverifikasi di <span className="font-mono text-ink">{syncSlug || '-'}</span>.
            </p>
            <form onSubmit={handleSubmitRecommendation} className="mt-4 space-y-3">
              <div>
                <label htmlFor="rec-login" className="block text-xs font-semibold text-ink">Username GitHub kontributor</label>
                <input
                  id="rec-login"
                  type="text"
                  value={recLogin}
                  onChange={(e) => setRecLogin(e.target.value)}
                  placeholder="username-kontributor"
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 font-mono text-xs text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                  required
                />
              </div>
              <div>
                <label htmlFor="rec-body" className="block text-xs font-semibold text-ink">Catatan (min. 20 karakter)</label>
                <textarea
                  id="rec-body"
                  rows={3}
                  minLength={20}
                  value={recBody}
                  onChange={(e) => setRecBody(e.target.value)}
                  placeholder="Ceritakan kualitas kerja dan kolaborasi kontributor ini..."
                  className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-xs text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                  required
                />
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={recIsRecommendation}
                  onChange={(e) => setRecIsRecommendation(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-brand-600"
                />
                <span>Tandai sebagai rekomendasi kerja</span>
              </label>
              <button
                type="submit"
                disabled={savingRec || !syncSlug}
                className="w-full rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600 disabled:opacity-40"
              >
                {savingRec ? 'Mengirim...' : 'Kirim rekomendasi'}
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}
