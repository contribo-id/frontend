import axios from 'axios';
import { useEffect, useMemo, useState } from 'react';
import type { AuthUser } from '../auth/types';
import {
  ChatIcon,
  CheckIcon,
  GitHubIcon,
  IssueIcon,
} from '../landing/components/Icons';
import { COMMUNITY_URL } from '../landing/data';
import { api, ensureCsrfCookie, extractApiError, fetchAllPages } from '../../lib/api';
import ReportButton from '../../components/ReportButton';
import { Link, navigate } from '../../lib/router';
import AskMaintainerPanel from './components/AskMaintainerPanel';
import ProjectForumTab from './components/ProjectForumTab';
import ProjectKanbanTab from './components/ProjectKanbanTab';
import {
  CLAIM_DURATION_DAYS,
  DIFFICULTY_LABEL,
  MAX_ACTIVE_CLAIMS,
  PROJECT_CATEGORIES,
  type DifficultyLevel,
  type ProjectCategory,
  type ProjectIssue,
  type ProjectRecord,
} from './types';

interface ApiProjectDetail {
  id: number;
  slug: string;
  title: string;
  summary: string;
  description: string | null;
  category: ProjectCategory;
  difficulty: DifficultyLevel;
  tech_stack: string[];
  estimated_effort_hours: number | null;
  open_issue_count: number;
  good_first_issue_count: number;
  links: {
    repository: string;
    organization: string;
    issues: string;
    good_first_issues: string;
    contributing: string | null;
  };
  contribution_steps: string[];
  chat: { platform: string; url: string } | null;
  maintainers: {
    github_login: string;
    name: string | null;
    avatar_url: string | null;
    mentoring_hours: string | null;
    office_hours: string | null;
  }[];
  follower_count: number;
  is_following: boolean;
}

interface ApiIssueItem {
  id: number;
  number: number;
  title: string;
  state: string;
  difficulty: DifficultyLevel | null;
  good_first_issue: boolean;
  labels: string[];
  url: string;
  is_claimed: boolean;
}

interface Props {
  slug: string;
  user: AuthUser | null;
  claimedIssueIds: number[];
  onClaimIssue: (issueId: number, isLive: boolean) => Promise<{ ok: boolean; message: string }>;
  onReleaseIssue: (issueId: number, isLive: boolean) => Promise<{ ok: boolean; message: string }>;
}

type DetailTab = 'issues' | 'forum' | 'kanban' | 'metrics';
type IssueFilter = 'all' | 'good_first' | 'available';

/**
 * Halaman Detail Proyek (`/projects/:slug`).
 * Memuat data langsung dari `GET /api/v1/projects/{slug}`, `GET .../issues`,
 * `GET/PUT .../checklist`, `PUT/DELETE .../follow`, serta `POST/DELETE /api/v1/issues/{id}/claim`.
 * Tidak memakai data contoh: proyek yang gagal dimuat akan menampilkan keadaan kosong.
 */
export default function ProjectDetailPage({
  slug,
  user,
  claimedIssueIds,
  onClaimIssue,
  onReleaseIssue,
}: Props) {
  const [liveProject, setLiveProject] = useState<ProjectRecord | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<'not-found' | 'network' | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  /** Tab awal bisa dibuka dari tautan `/projects/:slug?tab=diskusi`. */
  const [activeTab, setActiveTab] = useState<DetailTab>(() => {
    const tab = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('tab');
    return tab === 'diskusi' || tab === 'forum'
      ? 'forum'
      : tab === 'kanban'
        ? 'kanban'
        : tab === 'metrics' || tab === 'metrik'
          ? 'metrics'
          : 'issues';
  });
  const [issueFilter, setIssueFilter] = useState<IssueFilter>('all');
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [following, setFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState<number | null>(null);
  const [busyIssueId, setBusyIssueId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);
  const [projectMetrics, setProjectMetrics] = useState<Record<string, unknown> | null>(null);
  const [projectMetricsError, setProjectMetricsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFeedback(null);
    setLoadError(null);

    Promise.all([
      api.get<{ data: ApiProjectDetail }>(`/api/v1/projects/${encodeURIComponent(slug)}`),
      fetchAllPages<ApiIssueItem>(`/api/v1/projects/${encodeURIComponent(slug)}/issues`),
    ])
      .then(([projRes, issRes]) => {
        if (!active) return;
        const p = projRes.data.data;
        const issues: ProjectIssue[] = issRes.rows.map((iss) => ({
          id: iss.id,
          number: iss.number,
          title: iss.title,
          summary: '',
          difficulty: iss.difficulty ?? p.difficulty,
          good_first_issue: Boolean(iss.good_first_issue),
          labels: iss.labels ?? [],
          estimated_hours: p.estimated_effort_hours ?? 2,
          claimed_by: iss.is_claimed ? 'kontributor' : null,
          github_url: iss.url,
        }));

        const firstMaintainer = p.maintainers[0];
        const mapped: ProjectRecord = {
          id: p.id,
          slug: p.slug,
          name: p.title,
          full_name: p.links.repository.replace(/^https?:\/\/github\.com\//, ''),
          category: p.category,
          difficulty: p.difficulty,
          status: p.good_first_issue_count > 0 ? 'Butuh kontributor' : 'Aktif',
          is_active: true,
          summary: p.summary,
          description: p.description || p.summary,
          tech_stack: p.tech_stack ?? [],
          estimated_effort_hours: p.estimated_effort_hours ?? 2,
          github_url: p.links.repository,
          chat_channel: p.chat?.platform ? p.chat.platform : `#${p.slug}`,
          chat_url: p.chat?.url ?? COMMUNITY_URL,
          mentoring_hours: firstMaintainer?.mentoring_hours || 'Belum diatur maintainer',
          office_hours: firstMaintainer?.office_hours || 'Belum diatur maintainer',
          maintainers: p.maintainers.map((m) => ({
            login: m.github_login,
            name: m.name || `@${m.github_login}`,
            role: 'Maintainer',
          })),
          contribution_steps: p.contribution_steps ?? [],
          issues,
        };

        setLiveProject(mapped);
        setIsLive(true);
        setFollowing(Boolean(p.is_following));
        setFollowerCount(p.follower_count ?? 0);
      })
      .catch((err) => {
        if (!active) return;
        setLiveProject(null);
        setIsLive(false);
        setFollowing(false);
        setFollowerCount(null);
        setLoadError(axios.isAxiosError(err) && err.response?.status === 404 ? 'not-found' : 'network');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug, reloadKey]);

  // Muat progres checklist user dari backend bila sudah login & proyek live.
  useEffect(() => {
    if (!isLive || !user) return;
    let active = true;
    api
      .get<{ data: { index: number; done: boolean }[] }>(`/api/v1/projects/${encodeURIComponent(slug)}/checklist`)
      .then((res) => {
        if (!active) return;
        const done = (res.data.data ?? []).filter((s) => s.done).map((s) => s.index);
        setCompletedSteps(done);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isLive, user, slug]);

  useEffect(() => {
    if (!isLive) return;
    let active = true;
    setProjectMetricsError(null);
    api
      .get<{ data: Record<string, unknown> }>(`/api/v1/projects/${encodeURIComponent(slug)}/metrics`)
      .then((res) => {
        if (active) setProjectMetrics(res.data.data ?? {});
      })
      .catch((err) => {
        if (active) setProjectMetricsError(extractApiError(err, 'Metrik proyek belum dapat dimuat.'));
      });
    return () => {
      active = false;
    };
  }, [isLive, slug]);

  const project = liveProject;

  const visibleIssues = useMemo(() => {
    if (!project) return [];
    return project.issues.filter((iss) => {
      const isMine = claimedIssueIds.includes(iss.id);
      const isAvailable = iss.claimed_by === null && !isMine;
      if (issueFilter === 'good_first') return iss.good_first_issue;
      if (issueFilter === 'available') return isAvailable;
      return true;
    });
  }, [project, issueFilter, claimedIssueIds]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16 text-center text-sm text-slate-500">
        Memuat detail proyek...
      </div>
    );
  }

  if (!project) {
    const notFound = loadError === 'not-found';
    return (
      <div className="mx-auto max-w-3xl px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-slate-500">
          {notFound ? '404 · Proyek tidak ditemukan' : 'Koneksi ke API gagal'}
        </p>
        <h1 className="mt-3 text-2xl font-extrabold text-ink">
          {notFound ? `Proyek "${slug}" belum tersedia.` : 'Detail proyek belum bisa dimuat.'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {notFound
            ? 'Coba pilih proyek yang tersedia dari katalog utama.'
            : 'Periksa koneksi internetmu, lalu coba muat ulang.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {!notFound && (
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              Coba lagi
            </button>
          )}
          <Link
            to="/projects"
            className="rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-slate-400"
          >
            Kembali ke Katalog Proyek
          </Link>
        </div>
      </div>
    );
  }

  const categoryLabel = PROJECT_CATEGORIES.find((c) => c.id === project.category)?.label;

  const toggleFollow = async () => {
    if (!user && isLive) {
      navigate('/login');
      return;
    }
    const next = !following;
    setFollowing(next);
    if (followerCount !== null) setFollowerCount((c) => (c === null ? null : Math.max(0, c + (next ? 1 : -1))));

    if (!isLive) return;
    try {
      await ensureCsrfCookie();
      if (next) {
        await api.put(`/api/v1/projects/${encodeURIComponent(slug)}/follow`);
      } else {
        await api.delete(`/api/v1/projects/${encodeURIComponent(slug)}/follow`);
      }
    } catch (err) {
      setFollowing(!next);
      if (followerCount !== null) setFollowerCount((c) => (c === null ? null : Math.max(0, c + (next ? -1 : 1))));
      setFeedback({ kind: 'warn', text: extractApiError(err, 'Gagal memperbarui status ikuti proyek.') });
    }
  };

  const toggleStep = async (index: number) => {
    const next = completedSteps.includes(index)
      ? completedSteps.filter((i) => i !== index)
      : [...completedSteps, index];
    setCompletedSteps(next);

    if (!isLive || !user) return;
    try {
      await ensureCsrfCookie();
      await api.put(`/api/v1/projects/${encodeURIComponent(slug)}/checklist`, {
        completed_steps: next,
      });
    } catch (err) {
      setFeedback({ kind: 'warn', text: extractApiError(err, 'Gagal menyimpan progres panduan.') });
    }
  };

  const handleClaim = async (issueId: number, issueNumber: number) => {
    if (isLive && !user) {
      setFeedback({ kind: 'warn', text: 'Mengarahkan ke halaman masuk...' });
      navigate('/login?reason=claim');
      return;
    }
    setBusyIssueId(issueId);
    const result = await onClaimIssue(issueId, isLive);
    setBusyIssueId(null);
    setFeedback({
      kind: result.ok ? 'ok' : 'warn',
      text: result.ok
        ? `Issue #${issueNumber} berhasil diklaim (berlaku ${CLAIM_DURATION_DAYS} hari). Silakan fork repo dan buka PR.`
        : result.message,
    });
  };

  const handleRelease = async (issueId: number, issueNumber: number) => {
    setBusyIssueId(issueId);
    const result = await onReleaseIssue(issueId, isLive);
    setBusyIssueId(null);
    setFeedback({
      kind: result.ok ? 'ok' : 'warn',
      text: result.ok ? `Klaim pada issue #${issueNumber} dilepas.` : result.message,
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:py-14">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-slate-500">
        <Link to="/" className="hover:text-ink">Beranda</Link>
        <span>/</span>
        <Link to="/projects" className="hover:text-ink">Projects</Link>
        <span>/</span>
        <span className="text-ink">{project.name}</span>
      </nav>

      {/* Header proyek */}
      <div className="mt-5 rounded-2xl border border-line bg-white p-6 sm:p-7">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className="font-semibold text-ink">{categoryLabel}</span>
          <span>·</span>
          <span>Level {DIFFICULTY_LABEL[project.difficulty]}</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                project.status === 'Butuh kontributor' ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            {project.status}
          </span>
          <span className="sm:ml-auto font-mono">
            Estimasi ~{project.estimated_effort_hours} jam/issue
            {isLive && followerCount !== null && ` · ${followerCount} pengikut`}
          </span>
        </p>

        <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{project.name}</h1>
            <p className="mt-1 font-mono text-xs text-slate-500">
              {project.full_name}
              {project.tech_stack.length > 0 && ` · ${project.tech_stack.join(' · ')}`}
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-slate-600">{project.description}</p>
            <div className="mt-3">
              <ReportButton user={user} targetType="project" targetId={project.id} label="project ini" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={project.github_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              <GitHubIcon size={16} /> Buka di GitHub
            </a>
            <a
              href={project.chat_url}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm font-semibold text-ink transition hover:border-slate-400"
            >
              <ChatIcon size={16} /> {project.chat_channel}
            </a>
            <button
              type="button"
              aria-pressed={following}
              onClick={toggleFollow}
              className={`rounded-lg border px-3.5 py-2.5 text-sm font-semibold transition ${
                following
                  ? 'border-brand-500 bg-brand-50 text-brand-700'
                  : 'border-line bg-white text-slate-700 hover:border-slate-400'
              }`}
            >
              {following ? 'Mengikuti' : 'Ikuti proyek'}
            </button>
          </div>
        </div>

        <div className="mt-6 flex gap-6 border-t border-line pt-4 text-sm font-semibold" role="tablist" aria-label="Bagian proyek">
          {([
            ['issues', `Issue (${project.issues.length})`],
            ['forum', 'Diskusi'],
            ['kanban', 'Kanban Tim'],
            ['metrics', 'Metrik'],
          ] as const).map(([id, label]) => {
            const on = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setActiveTab(id)}
                className={`relative pb-1 transition-colors ${
                  on ? 'text-brand-700' : 'text-slate-500 hover:text-ink'
                }`}
              >
                {label}
                {on && <span className="absolute inset-x-0 -bottom-4 h-0.5 bg-brand-600" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'kanban' ? (
        <div className="mt-8">
          <ProjectKanbanTab slug={project.slug} isLive={isLive} user={user} />
        </div>
      ) : activeTab === 'metrics' ? (
        <div className="mt-8 rounded-2xl border border-line bg-white p-6">
          <h2 className="text-xl font-extrabold text-ink">Metrik proyek</h2>
          <p className="mt-1 text-xs text-slate-500">Data langsung dari <span className="font-mono">GET /api/v1/projects/{slug}/metrics</span></p>
          {projectMetricsError ? (
            <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{projectMetricsError}</p>
          ) : !projectMetrics ? (
            <p className="mt-6 text-sm text-slate-500">Memuat metrik proyek...</p>
          ) : (
            <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['Kontributor', projectMetrics.contributors ?? projectMetrics.total_contributors],
                ['PR terbuka', projectMetrics.open_pull_requests ?? projectMetrics.open_prs],
                ['PR merged', projectMetrics.merged_pull_requests ?? projectMetrics.merged_prs],
                ['Issue terbuka', projectMetrics.open_issues ?? projectMetrics.open_issue_count],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-xl border border-line bg-paper p-4">
                  <dt className="font-mono text-[10px] uppercase text-slate-500">{String(label)}</dt>
                  <dd className="mt-1 text-2xl font-extrabold text-ink">
                    {typeof value === 'number' ? value.toLocaleString('id-ID') : value ? String(value) : '-'}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
          <div>
            {activeTab === 'forum' ? (
              <ProjectForumTab slug={project.slug} isLive={isLive} user={user} />
            ) : (
              <section aria-labelledby="issues-heading">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 id="issues-heading" className="text-xl font-extrabold tracking-tight text-ink">
                      Daftar Issue
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Klaim aktifmu: <span className="font-mono font-bold text-ink">{claimedIssueIds.length}/{MAX_ACTIVE_CLAIMS}</span> · masa berlaku {CLAIM_DURATION_DAYS} hari
                    </p>
                  </div>

                  <div className="inline-flex rounded-lg border border-line bg-white p-0.5 text-xs font-semibold" role="group" aria-label="Filter issue">
                    {([
                      ['all', 'Semua'],
                      ['good_first', 'Good first'],
                      ['available', 'Tersedia'],
                    ] as const).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setIssueFilter(id)}
                        className={`rounded-md px-2.5 py-1 transition ${
                          issueFilter === id ? 'bg-ink text-white' : 'text-slate-600 hover:text-ink'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {feedback && (
                  <div
                    role="status"
                    className={`enter mt-4 rounded-xl border px-4 py-3 text-sm font-medium ${
                      feedback.kind === 'warn'
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    }`}
                  >
                    {feedback.text}
                  </div>
                )}

                <div className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                  {visibleIssues.length === 0 ? (
                    <div className="px-5 py-10 text-center text-sm text-slate-600">
                      Belum ada issue terbuka pada filter ini.
                    </div>
                  ) : (
                    visibleIssues.map((iss) => {
                      const claimedByMe = claimedIssueIds.includes(iss.id);
                      const claimedByOther = !claimedByMe && iss.claimed_by !== null;
                      const busy = busyIssueId === iss.id;

                      return (
                        <article
                          key={iss.id}
                          className={`p-5 transition-colors ${claimedByMe ? 'bg-brand-50/40' : 'hover:bg-paper/60'}`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="inline-flex items-center gap-1 font-mono font-semibold text-ink">
                                <IssueIcon size={14} className={claimedByOther ? 'text-slate-400' : 'text-emerald-600'} />
                                #{iss.number}
                              </span>
                              <span>·</span>
                              <span>{DIFFICULTY_LABEL[iss.difficulty]}</span>
                              {iss.good_first_issue && (
                                <>
                                  <span>·</span>
                                  <span className="font-mono font-semibold text-emerald-700">good first issue</span>
                                </>
                              )}
                            </p>
                            <span className="font-mono text-[11px]">~{iss.estimated_hours} jam</span>
                          </div>

                          <h3 className="mt-2 text-base font-bold text-ink">{iss.title}</h3>
                          {iss.summary && <p className="mt-1 text-sm leading-relaxed text-slate-600">{iss.summary}</p>}

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-4">
                              <Link to={`/issues/${iss.id}`} className="font-semibold text-brand-700 hover:underline">
                                Detail issue
                              </Link>
                              <a
                                href={iss.github_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-ink"
                              >
                                <GitHubIcon size={14} /> Lihat di GitHub
                              </a>
                            </div>

                            {claimedByMe ? (
                              <div className="flex items-center gap-3">
                                <span className="font-mono font-semibold text-brand-700">
                                  Diklaim olehmu · {CLAIM_DURATION_DAYS} hari tersisa
                                </span>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleRelease(iss.id, iss.number)}
                                  className="rounded-lg border border-line bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:border-slate-400 hover:text-ink disabled:opacity-50"
                                >
                                  {busy ? 'Memproses...' : 'Lepas klaim'}
                                </button>
                              </div>
                            ) : claimedByOther ? (
                              <span className="font-mono text-slate-500">
                                Sedang diklaim kontributor lain
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleClaim(iss.id, iss.number)}
                                className="rounded-lg bg-ink px-3.5 py-1.5 font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50"
                              >
                                {busy ? 'Mengklaim...' : 'Ambil Issue'}
                              </button>
                            )}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            )}
          </div>

          <aside className="space-y-5">
            {/* key: panel dibuat ulang saat proyek berganti agar pesan lama tidak terbawa. */}
            <AskMaintainerPanel
              key={`${project.slug}-${isLive}`}
              project={project}
              isLive={isLive}
              user={user}
              onOpenForum={() => setActiveTab('forum')}
            />
            {project.contribution_steps.length > 0 && (
              <div className="rounded-2xl border border-line bg-white p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-ink">Panduan kontribusi</h2>
                  <span className="font-mono text-xs text-slate-500">
                    {completedSteps.length}/{project.contribution_steps.length}
                  </span>
                </div>

                <ul className="mt-3 space-y-2">
                  {project.contribution_steps.map((stepText, idx) => {
                    const done = completedSteps.includes(idx);
                    return (
                      <li key={idx}>
                        <button
                          type="button"
                          onClick={() => toggleStep(idx)}
                          className={`flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left text-xs leading-relaxed transition ${
                            done
                              ? 'border-brand-200 bg-brand-50/50 text-slate-600'
                              : 'border-line bg-paper text-slate-700 hover:border-slate-400'
                          }`}
                        >
                          <span
                            className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border ${
                              done ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white'
                            }`}
                          >
                            {done && <CheckIcon size={11} />}
                          </span>
                          <span className={done ? 'line-through opacity-75' : ''}>{stepText}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className="rounded-2xl border border-line bg-white p-5">
              <h2 className="text-sm font-bold text-ink">Maintainer & mentoring</h2>
              {project.maintainers.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">Belum ada maintainer yang ditetapkan.</p>
              ) : (
                <ul className="mt-3 divide-y divide-line">
                  {project.maintainers.map((m) => (
                    <li key={m.login} className="flex items-center justify-between gap-2 py-2.5 text-xs first:pt-0 last:pb-0">
                      <div>
                        <p className="font-semibold text-ink">{m.name}</p>
                        <p className="font-mono text-[11px] text-slate-500">@{m.login} · {m.role}</p>
                      </div>
                      <Link to={`/u/${m.login}`} className="font-semibold text-brand-600 hover:underline">
                        Profil
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-xs">
                <div>
                  <dt className="text-slate-500">Jam mentoring</dt>
                  <dd className="mt-0.5 font-medium text-ink">{project.mentoring_hours}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Office hours</dt>
                  <dd className="mt-0.5 font-medium text-ink">{project.office_hours}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
