import { useCallback, useEffect, useState } from 'react';
import type { AuthUser } from '../auth/types';
import { CheckIcon, IssueIcon, PullRequestIcon } from '../landing/components/Icons';
import {
  DIFFICULTY_LABEL,
  MAX_ACTIVE_CLAIMS,
  PROJECT_CATEGORIES,
  type ProjectCategory,
} from '../projects/types';
import { api, ensureCsrfCookie, extractApiError } from '../../lib/api';
import { Link } from '../../lib/router';
import { CreateProjectCard } from './CreateProjectCard';

interface ApiClaimItem {
  id: number;
  status: string;
  expires_at: string;
  issue: {
    id: number;
    title: string;
    url: string;
    project: string;
  };
}

interface ApiMyPrItem {
  id: number;
  project: string;
  number: number;
  title: string;
  url: string;
  state: 'open' | 'merged' | 'closed';
  review_state: string | null;
  verification_status: 'pending' | 'verified' | 'valid' | 'invalid';
  hidden: boolean;
  opened_at: string | null;
  merged_at: string | null;
}

interface ApiRecommendedIssue {
  id: number;
  number: number;
  title: string;
  url: string;
  project: { slug: string; title: string };
}

interface ApiNotification {
  id: string;
  message?: string;
  title?: string;
  body?: string;
  url?: string;
  read_at: string | null;
  created_at: string;
}

interface ApiFollowedProject {
  slug: string;
  title: string;
  summary?: string;
  category?: ProjectCategory;
}

interface Props {
  user: AuthUser | null;
  onReleaseIssue: (issueId: number) => Promise<void>;
}

function daysLeft(expiresAt: string): number {
  const diff = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

function formatShortDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function prStatusDisplay(pr: ApiMyPrItem): { label: string; tone: string; isVerified: boolean } {
  if (pr.verification_status === 'verified' || pr.verification_status === 'valid') {
    return { label: 'contribo:valid', tone: 'text-brand-700', isVerified: true };
  }
  if (pr.verification_status === 'invalid') {
    return { label: 'contribo:invalid', tone: 'text-rose-700', isVerified: false };
  }
  if (pr.state === 'merged') {
    return { label: 'Merged · menunggu validasi', tone: 'text-slate-700', isVerified: false };
  }
  if (pr.review_state === 'changes_requested') {
    return { label: 'Perlu revisi', tone: 'text-amber-700', isVerified: false };
  }
  return { label: pr.state === 'closed' ? 'Ditutup' : 'Menunggu review', tone: 'text-slate-600', isVerified: false };
}

/**
 * Halaman Dashboard Kontributor (`/dashboard`) tersambung langsung ke:
 * - `GET /api/v1/me/claims` & `DELETE /api/v1/issues/{id}/claim`
 * - `GET /api/v1/me/pull-requests` & `PATCH /api/v1/me/pull-requests/{id}`
 * - `GET /api/v1/me/recommended-issues`
 * - `GET /api/v1/me/notifications` & `POST /api/v1/me/notifications/read-all`
 */
export default function DashboardPage({ user, onReleaseIssue }: Props) {
  const [claims, setClaims] = useState<ApiClaimItem[]>([]);
  const [prs, setPrs] = useState<ApiMyPrItem[]>([]);
  const [recommended, setRecommended] = useState<ApiRecommendedIssue[]>([]);
  const [notifications, setNotifications] = useState<ApiNotification[]>([]);
  const [followedProjects, setFollowedProjects] = useState<ApiFollowedProject[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [claimRes, prRes, notifRes, followRes] = await Promise.all([
        api.get<{ data: ApiClaimItem[] }>('/api/v1/me/claims'),
        api.get<{ data: ApiMyPrItem[] }>('/api/v1/me/pull-requests'),
        api.get<{ data: ApiNotification[]; meta?: { unread?: number } }>('/api/v1/me/notifications'),
        api.get<{ data: ApiFollowedProject[] }>('/api/v1/me/follows'),
      ]);
      setClaims((claimRes.data.data ?? []).filter((c) => c.status === 'active'));
      setPrs(prRes.data.data ?? []);
      setNotifications(notifRes.data.data ?? []);
      setFollowedProjects(followRes.data.data ?? []);
      setUnreadCount(notifRes.data.meta?.unread ?? (notifRes.data.data ?? []).filter((n) => !n.read_at).length);

      if (user.onboarded) {
        api
          .get<{ data: ApiRecommendedIssue[] }>('/api/v1/me/recommended-issues')
          .then((recRes) => setRecommended((recRes.data.data ?? []).slice(0, 4)))
          .catch(() => setRecommended([]));
      }
    } catch (err) {
      setNotice(extractApiError(err, 'Sebagian data dashboard gagal dimuat.'));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-slate-500">Perlu masuk</p>
        <h1 className="mt-2.5 text-2xl font-extrabold text-ink">Masuk untuk membuka Dashboard Kontributor.</h1>
        <p className="mt-2 text-sm text-slate-600">
          Pantau klaim issue aktif, status review PR, dan notifikasi proyek dari satu tempat.
        </p>
        <Link
          to="/login"
          className="mt-6 inline-block rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          Masuk dengan GitHub
        </Link>
      </div>
    );
  }

  const handleRelease = async (issueId: number) => {
    await onReleaseIssue(issueId);
    setClaims((prev) => prev.filter((c) => c.issue.id !== issueId));
  };

  const togglePrVisibility = async (pr: ApiMyPrItem) => {
    const nextHidden = !pr.hidden;
    setPrs((prev) => prev.map((row) => (row.id === pr.id ? { ...row, hidden: nextHidden } : row)));
    try {
      await ensureCsrfCookie();
      await api.patch(`/api/v1/me/pull-requests/${pr.id}`, { hidden: nextHidden });
    } catch (err) {
      setPrs((prev) => prev.map((row) => (row.id === pr.id ? { ...row, hidden: pr.hidden } : row)));
      setNotice(extractApiError(err, 'Gagal memperbarui visibilitas PR.'));
    }
  };

  const markAllRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read_at: n.read_at ?? new Date().toISOString() })));
    setUnreadCount(0);
    try {
      await ensureCsrfCookie();
      await api.post('/api/v1/me/notifications/read-all');
    } catch {
      // Abaikan bila sudah dibaca.
    }
  };

  const areaNames = user.areas
    .map((a) => PROJECT_CATEGORIES.find((c) => c.id === a)?.label)
    .filter(Boolean)
    .join(', ');

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:py-14">
      <div className="flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs text-slate-500">Dashboard · @{user.login}</p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Selamat datang, {user.name.split(' ')[0]}.
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {areaNames ? `Bidang ${areaNames} · ` : ''}Level {DIFFICULTY_LABEL[user.level]} ·{' '}
            <Link to="/onboarding" className="font-semibold text-brand-600 hover:underline">
              Ubah preferensi
            </Link>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/u/${user.login}`}
            className="rounded-lg border border-line bg-white px-3.5 py-2 text-sm font-semibold text-ink transition hover:border-slate-400"
          >
            Lihat Portofolio Publik
          </Link>
          <Link
            to="/projects"
            className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            Cari Issue Baru
          </Link>
        </div>
      </div>

      {notice && (
        <div role="status" className="enter mt-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
          {notice}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <CreateProjectCard user={user} />

          {/* 1. Klaim Issue Aktif */}
          <section aria-labelledby="claims-heading">
            <div className="flex items-baseline justify-between">
              <h2 id="claims-heading" className="text-lg font-extrabold text-ink">
                Klaim issue aktif
              </h2>
              <span className="font-mono text-xs text-slate-500">
                {claims.length}/{MAX_ACTIVE_CLAIMS} slot terpakai
              </span>
            </div>

            {loading ? (
              <div className="mt-3 rounded-2xl border border-line bg-white p-6 text-center text-xs text-slate-500">
                Memuat klaim aktif...
              </div>
            ) : claims.length === 0 ? (
              <div className="mt-3 rounded-2xl border border-line bg-white p-5">
                <p className="text-sm font-semibold text-ink">Belum ada issue yang sedang kamu klaim.</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Pilih satu issue terbuka dari katalog proyek lalu klik <strong>Ambil Issue</strong> agar tidak dikerjakan dobel.
                </p>

                {recommended.length > 0 && (
                  <div className="mt-4 divide-y divide-line border-t border-line pt-2">
                    {recommended.map((iss) => (
                      <div key={iss.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                        <div className="min-w-0">
                          <Link
                            to={`/projects/${iss.project.slug}`}
                            className="block truncate font-semibold text-ink hover:text-brand-600"
                          >
                            #{iss.number} {iss.title}
                          </Link>
                          <p className="text-xs text-slate-500">{iss.project.title}</p>
                        </div>
                        <Link
                          to={`/projects/${iss.project.slug}`}
                          className="shrink-0 text-xs font-semibold text-brand-600 hover:underline"
                        >
                          Buka
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
                {claims.map((claim) => (
                  <div key={claim.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <IssueIcon size={14} className="text-brand-600" />
                        <span className="font-mono font-medium text-ink">{claim.issue.project}</span>
                        <span>·</span>
                        <span>{daysLeft(claim.expires_at)} hari tersisa</span>
                      </p>
                      <Link
                        to={`/projects/${claim.issue.project}`}
                        className="mt-1 block text-sm font-bold text-ink hover:text-brand-600"
                      >
                        {claim.issue.title}
                      </Link>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <a
                        href={claim.issue.url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-ink hover:border-slate-400"
                      >
                        GitHub
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRelease(claim.issue.id)}
                        className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:text-rose-700"
                      >
                        Lepas
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 2. Pelacak Status Pull Request */}
          <section aria-labelledby="prs-heading">
            <div className="flex items-baseline justify-between">
              <h2 id="prs-heading" className="text-lg font-extrabold text-ink">
                Pull Request saya
              </h2>
              <span className="font-mono text-xs text-slate-500">Sinkron otomatis via webhook GitHub</span>
            </div>

            <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
              {loading ? (
                <p className="p-6 text-center text-xs text-slate-500">Memuat Pull Request...</p>
              ) : prs.length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">
                  Belum ada Pull Request yang tercatat di repositori organisasi contribo-id.
                </p>
              ) : (
                prs.map((pr) => {
                  const st = prStatusDisplay(pr);
                  return (
                    <article key={pr.id} className="p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className={`inline-flex items-center gap-1 font-mono font-semibold ${st.tone}`}>
                          {st.isVerified && <CheckIcon size={12} />}
                          {st.label}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">
                          {pr.project} · {formatShortDate(pr.merged_at ?? pr.opened_at)}
                        </span>
                      </div>

                      <h3 className="mt-2 flex items-start gap-2 text-sm font-bold text-ink">
                        <PullRequestIcon size={16} className="mt-0.5 shrink-0 text-slate-500" />
                        <a href={pr.url} target="_blank" rel="noreferrer" className="hover:text-brand-600">
                          {pr.title} <span className="font-mono text-xs font-normal text-slate-400">#{pr.number}</span>
                        </a>
                      </h3>

                      {st.isVerified && (
                        <div className="mt-2.5 pl-6 text-xs text-slate-500">
                          <button
                            type="button"
                            onClick={() => togglePrVisibility(pr)}
                            className="font-semibold text-slate-600 hover:text-ink"
                          >
                            {pr.hidden ? 'Disembunyikan · Tampilkan lagi di portofolio' : 'Sembunyikan dari portofolio'}
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Sidebar kanan: Notifikasi */}
        <aside>
          <div className="mb-6 rounded-2xl border border-line bg-white p-5">
            <h2 className="text-sm font-bold text-ink">Proyek yang diikuti</h2>
            {followedProjects.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">Belum ada proyek yang kamu ikuti.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {followedProjects.map((project) => (
                  <li key={project.slug} className="py-2.5 first:pt-0 last:pb-0">
                    <Link to={`/projects/${project.slug}`} className="block text-xs font-bold text-ink hover:text-brand-600">
                      {project.title}
                    </Link>
                    {project.summary && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">{project.summary}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-2xl border border-line bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-ink">
                Notifikasi {unreadCount > 0 && <span className="ml-1 font-mono text-xs text-brand-600">({unreadCount})</span>}
              </h2>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="text-xs font-semibold text-brand-600 hover:underline"
                >
                  Tandai dibaca
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">Belum ada notifikasi baru.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {notifications.map((n) => {
                  const text = n.message ?? n.title ?? n.body ?? 'Pembaruan baru';
                  const isRead = n.read_at !== null;
                  return (
                    <li key={n.id} className="py-3 first:pt-1 last:pb-0">
                      <p className={`text-xs leading-relaxed ${isRead ? 'text-slate-500' : 'font-medium text-ink'}`}>
                        {!isRead && <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-brand-600 align-middle" />}
                        {text}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-slate-400">{formatShortDate(n.created_at)}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
