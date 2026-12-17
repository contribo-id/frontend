import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  BadgeIcon,
  CheckIcon,
  GitHubIcon,
  PullRequestIcon,
} from '../landing/components/Icons';
import {
  DIFFICULTY_LABEL,
  PROJECT_CATEGORIES,
  type ProjectCategory,
} from '../projects/types';
import ReportButton from '../../components/ReportButton';
import type { AuthUser } from '../auth/types';
import { api, ensureCsrfCookie, extractApiError } from '../../lib/api';
import { Link } from '../../lib/router';
import type { PublicPortfolio } from './types';

interface Props {
  username: string;
  isOwner?: boolean;
  /** Akun yang sedang melihat halaman (untuk tombol Laporkan). */
  viewer?: AuthUser | null;
}

interface ApiPortfolioPayload {
  user: {
    id?: number;
    github_login: string;
    name: string | null;
    avatar_url: string | null;
    cv_url: string | null;
    areas: ProjectCategory[];
    github_url: string;
  };
  summary: {
    verified_count: number;
    by_category: Record<string, number>;
  };
  contributions: {
    title: string;
    url: string;
    project: string;
    project_slug?: string;
    category: ProjectCategory;
    merged_at: string | null;
    verified_by: string | null;
  }[];
  badges: {
    key: string;
    label?: string;
    name?: string;
    description?: string;
  }[];
  testimonials: {
    id?: number;
    body: string;
    is_recommendation: boolean;
    mentor: string | null;
    project: string;
    project_slug?: string;
    created_at: string;
  }[];
}

const HEATMAP_CELL: Record<number, string> = {
  0: 'bg-slate-100',
  1: 'bg-brand-100',
  2: 'bg-brand-200',
  3: 'bg-brand-600',
};

function makeInitials(name: string, login: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return (name || login).slice(0, 2).toUpperCase();
}

function formatDate(iso: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function buildActivityWeeks(entries: { date: string; count: number }[]): number[][] {
  const byDate = new Map(entries.map((e) => [e.date, e.count]));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weeks: number[][] = [];
  for (let w = 11; w >= 0; w--) {
    const col: number[] = [];
    for (let d = 6; d >= 0; d--) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - (w * 7 + d));
      const key = dt.toISOString().slice(0, 10);
      const count = byDate.get(key) ?? 0;
      col.push(count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3);
    }
    weeks.push(col);
  }
  return weeks;
}

function mapApiToPortfolio(
  data: ApiPortfolioPayload,
  heatmap: { date: string; count: number }[] = [],
): PublicPortfolio & { avatar_url?: string | null; user_id?: number } {
  const login = data.user.github_login;
  const name = data.user.name || login;
  return {
    login,
    name,
    initials: makeInitials(name, login),
    avatar_color: 'bg-brand-600',
    avatar_url: data.user.avatar_url,
    user_id: data.user.id,
    headline: 'Kontributor Open Source · Contribo',
    affiliation: 'Akun terhubung GitHub',
    areas: data.user.areas ?? [],
    level: 'beginner',
    github_url: data.user.github_url,
    cv_url: data.user.cv_url ?? undefined,
    joined_label: 'Terverifikasi GitHub',
    activity_weeks: buildActivityWeeks(heatmap),
    badges: (data.badges ?? []).map((b) => ({
      id: b.key,
      label: b.label ?? b.name ?? b.key,
      description: b.description ?? 'Lencana kontribusi terverifikasi.',
    })),
    verified_prs: (data.contributions ?? []).map((c, idx) => ({
      id: idx + 1,
      pr_number: idx + 1,
      title: c.title,
      project_slug: c.project_slug ?? c.project.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      project_name: c.project,
      repo_full_name: c.project,
      category: c.category,
      difficulty: 'beginner',
      merged_at: formatDate(c.merged_at),
      verified_by_login: c.verified_by ?? 'maintainer',
      verified_by_name: c.verified_by ? `@${c.verified_by}` : 'Maintainer',
      summary: '',
      github_pr_url: c.url,
    })),
    testimonials: (data.testimonials ?? []).map((t, idx) => ({
      // id negatif = respons lama tanpa id testimoni; jangan dipakai untuk aksi ke backend.
      id: t.id ?? -(idx + 1),
      author_name: t.mentor ? `@${t.mentor}` : 'Maintainer',
      author_login: t.mentor ?? 'maintainer',
      project_name: t.project,
      project_slug: t.project_slug ?? t.project.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      is_recommendation: t.is_recommendation,
      body: t.body,
      created_at: formatDate(t.created_at),
    })),
  };
}

/**
 * Halaman Profil Portofolio Publik (`/u/:username`).
 * Data diambil dari `GET /api/v1/users/{login}/portfolio`; tidak ada profil contoh.
 * Kegagalan jaringan dibedakan dari 404 agar pengguna tidak mengira profilnya dihapus.
 */
import { dashboardPath } from '../../lib/routes';

export default function PublicPortfolioPage({ username, isOwner = false, viewer = null }: Props) {
  const [profile, setProfile] = useState<(PublicPortfolio & { avatar_url?: string | null; user_id?: number }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [areaFilter, setAreaFilter] = useState<'all' | ProjectCategory>('all');
  const [copied, setCopied] = useState(false);
  const [testimonialNotice, setTestimonialNotice] = useState<string | null>(null);

  const load = useCallback(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    setAreaFilter('all');

    Promise.all([
      api.get<{ data: ApiPortfolioPayload }>(`/api/v1/users/${encodeURIComponent(username)}/portfolio`),
      api
        .get<{ data: { heatmap: { date: string; count: number }[] } }>(
          `/api/v1/users/${encodeURIComponent(username)}/activity`,
        )
        .catch(() => ({ data: { data: { heatmap: [] } } })),
    ])
      .then(([portRes, actRes]) => {
        if (!active) return;
        setProfile(mapApiToPortfolio(portRes.data.data, actRes.data.data.heatmap ?? []));
      })
      .catch((err) => {
        if (!active) return;
        setProfile(null);
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        setLoadError(status === 404 ? 'notfound' : 'network');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [username]);

  useEffect(() => {
    const cleanup = load();
    return cleanup;
  }, [load]);

  const visiblePrs = useMemo(() => {
    if (!profile) return [];
    return areaFilter === 'all'
      ? profile.verified_prs
      : profile.verified_prs.filter((pr) => pr.category === areaFilter);
  }, [profile, areaFilter]);

  const hideTestimonial = async (testimonialId: number) => {
    if (testimonialId <= 0) return;
    if (!window.confirm('Sembunyikan testimoni ini dari portofolio publik?')) return;
    try {
      await ensureCsrfCookie();
      await api.patch(`/api/v1/me/testimonials/${testimonialId}`, { hidden: true });
      setProfile((prev) => prev
        ? { ...prev, testimonials: prev.testimonials.filter((testimonial) => testimonial.id !== testimonialId) }
        : prev);
      setTestimonialNotice('Testimoni disembunyikan dari portofolio.');
    } catch (err) {
      setTestimonialNotice(extractApiError(err, 'Gagal menyembunyikan testimoni.'));
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-5 py-16 text-center text-sm text-slate-500">
        Memuat portofolio @{username}...
      </div>
    );
  }

  if (!profile) {
    const isNetworkError = loadError === 'network';
    return (
      <div className="mx-auto max-w-3xl px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-slate-500">
          {isNetworkError ? 'Koneksi gagal' : '404 · Profil tidak ditemukan'}
        </p>
        <h1 className="mt-3 text-2xl font-extrabold text-ink">
          {isNetworkError
            ? 'Portofolio belum bisa dimuat.'
            : `Portofolio “@${username}” belum tersedia.`}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {isNetworkError
            ? 'Server contribo.id tidak dapat dihubungi. Periksa koneksimu, lalu coba lagi.'
            : 'Profil mungkin disembunyikan pemiliknya (pengaturan privasi) atau username belum terdaftar.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {isNetworkError && (
            <button
              type="button"
              onClick={() => load()}
              className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              Coba lagi
            </button>
          )}
          {!isNetworkError && isOwner && (
            <Link
              to={dashboardPath(viewer, 'settings')}
              className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              Aktifkan di Pengaturan Akun
            </Link>
          )}
          <Link
            to="/projects"
            className="rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-slate-400"
          >
            Jelajahi Proyek
          </Link>
        </div>
      </div>
    );
  }

  const distinctProjects = new Set(profile.verified_prs.map((pr) => pr.project_slug)).size;
  const distinctAreas = Array.from(new Set(profile.verified_prs.map((pr) => pr.category)));

  const copyProfileUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:py-14">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <p className="font-mono">
          contribo.id/u/{profile.login}
          {isOwner && <span className="ml-2 text-brand-600">· Profil publikmu</span>}
        </p>
        <p className="font-mono">Dapat diakses rekruter tanpa login</p>
      </div>
      {!isOwner && (
        <div className="mt-2">
          <ReportButton user={viewer} targetType="user" targetId={profile.user_id} label="profil ini" />
        </div>
      )}

      {/* Header profil */}
      <section className="mt-4 rounded-2xl border border-line bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-4">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.name}
                className="h-14 w-14 shrink-0 rounded-xl border border-line object-cover"
              />
            ) : (
              <div
                className={`grid h-14 w-14 shrink-0 place-items-center rounded-xl text-lg font-extrabold text-white ${profile.avatar_color}`}
                aria-hidden="true"
              >
                {profile.initials}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{profile.name}</h1>
                <span className="font-mono text-sm text-slate-500">@{profile.login}</span>
              </div>
              <p className="mt-1 text-[15px] font-medium text-slate-700">{profile.headline}</p>
              <p className="mt-1.5 text-xs text-slate-500">
                {profile.affiliation} · {profile.joined_label}
                {profile.areas.length > 0 && (
                  <>
                    {' '}· Bidang{' '}
                    <span className="font-semibold text-ink">
                      {profile.areas
                        .map((a) => PROJECT_CATEGORIES.find((c) => c.id === a)?.label)
                        .filter(Boolean)
                        .join(', ')}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {profile.cv_url && (
              <a
                href={profile.cv_url}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-line bg-white px-3.5 py-2 text-sm font-semibold text-ink transition hover:border-slate-400"
              >
                Lihat CV
              </a>
            )}
            <button
              type="button"
              onClick={copyProfileUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-2 text-sm font-semibold text-ink transition hover:border-slate-400"
            >
              {copied ? (
                <>
                  <CheckIcon size={15} className="text-emerald-600" /> Tautan disalin
                </>
              ) : (
                'Salin tautan'
              )}
            </button>
            <a
              href={profile.github_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              <GitHubIcon size={15} /> GitHub
            </a>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-3 gap-6 border-t border-line pt-5">
          <div>
            <dt className="text-xs font-medium text-slate-500">PR Terverifikasi</dt>
            <dd className="mt-1 font-mono text-2xl font-bold text-brand-600">{profile.verified_prs.length}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Proyek Berbeda</dt>
            <dd className="mt-1 font-mono text-2xl font-bold text-ink">{distinctProjects}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Bidang Aktif</dt>
            <dd className="mt-1 font-mono text-2xl font-bold text-ink">{distinctAreas.length}</dd>
          </div>
        </dl>
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_300px]">
        <section aria-labelledby="verified-prs-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="verified-prs-heading" className="text-xl font-extrabold tracking-tight text-ink">
                Kontribusi Terverifikasi
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Hanya PR yang di-merge dan diberi label <span className="font-mono text-ink">contribo:valid</span> oleh maintainer.
              </p>
            </div>

            {distinctAreas.length > 1 && (
              <div className="inline-flex rounded-lg border border-line bg-white p-0.5 text-xs font-semibold" role="group" aria-label="Filter bidang PR">
                <button
                  type="button"
                  onClick={() => setAreaFilter('all')}
                  className={`rounded-md px-2.5 py-1 transition ${
                    areaFilter === 'all' ? 'bg-ink text-white' : 'text-slate-600 hover:text-ink'
                  }`}
                >
                  Semua
                </button>
                {distinctAreas.map((area) => {
                  const label = PROJECT_CATEGORIES.find((c) => c.id === area)?.label;
                  const on = areaFilter === area;
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() => setAreaFilter(area)}
                      className={`rounded-md px-2.5 py-1 transition ${
                        on ? 'bg-ink text-white' : 'text-slate-600 hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {visiblePrs.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-bold text-ink">Belum ada PR terverifikasi.</p>
                <p className="mt-1 text-xs text-slate-600">
                  {isOwner
                    ? 'Ambil issue dari Katalog Proyek, kirim PR di GitHub, lalu tunggu verifikasi maintainer.'
                    : 'Kontributor ini belum memiliki PR berlabel contribo:valid yang ditampilkan.'}
                </p>
                {isOwner && (
                  <Link
                    to="/projects"
                    className="mt-4 inline-block rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600"
                  >
                    Cari Issue Pertama
                  </Link>
                )}
              </div>
            ) : (
              visiblePrs.map((pr) => {
                const areaLabel = PROJECT_CATEGORIES.find((c) => c.id === pr.category)?.label;
                return (
                  <article key={pr.id} className="p-5 transition-colors hover:bg-paper/60">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-brand-700">
                          <CheckIcon size={12} /> valid
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-ink">{pr.repo_full_name}</span>
                        <span aria-hidden="true">·</span>
                        <span>{areaLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{DIFFICULTY_LABEL[pr.difficulty]}</span>
                      </p>
                      <span className="font-mono text-[11px]">{pr.merged_at}</span>
                    </div>

                    <h3 className="mt-2.5 flex items-start gap-2 text-base font-bold text-ink">
                      <PullRequestIcon size={17} className="mt-0.5 shrink-0 text-brand-600" />
                      <span>{pr.title}</span>
                    </h3>

                    {pr.summary && (
                      <p className="mt-1.5 pl-6 text-sm leading-relaxed text-slate-600">{pr.summary}</p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pl-6 text-xs text-slate-500">
                      <span>
                        Diverifikasi oleh <span className="font-semibold text-ink">{pr.verified_by_name}</span>
                      </span>
                      <a
                        href={pr.github_pr_url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-brand-600 hover:underline"
                      >
                        Lihat PR di GitHub
                      </a>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-line bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-ink">Aktivitas 12 minggu</h2>
              <span className="font-mono text-[11px] text-slate-500">PR & review</span>
            </div>
            <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1" aria-label="Peta panas aktivitas kontribusi 12 minggu terakhir">
              {profile.activity_weeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-1.5">
                  {week.map((val, di) => (
                    <span
                      key={di}
                      className={`h-3.5 w-3.5 rounded-[3px] ${HEATMAP_CELL[val] ?? 'bg-slate-100'}`}
                      title={`Minggu ${wi + 1}, hari ${di + 1}: ${val} aktivitas`}
                    />
                  ))}
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-end gap-1.5 text-[11px] text-slate-500">
              <span>Sedikit</span>
              {[0, 1, 2, 3].map((v) => (
                <span key={v} className={`h-2.5 w-2.5 rounded-[2px] ${HEATMAP_CELL[v]}`} />
              ))}
              <span>Aktif</span>
            </div>
          </div>

          {profile.badges.length > 0 && (
            <div className="rounded-2xl border border-line bg-white p-5">
              <h2 className="text-sm font-bold text-ink">Pencapaian terverifikasi</h2>
              <ul className="mt-3 divide-y divide-line">
                {profile.badges.map((b) => (
                  <li key={b.id} className="flex items-start gap-2.5 py-2.5 first:pt-0 last:pb-0">
                    <BadgeIcon size={16} className="mt-0.5 shrink-0 text-brand-600" />
                    <div>
                      <p className="text-xs font-bold text-ink">{b.label}</p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">{b.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {profile.testimonials.length > 0 && (
            <div className="rounded-2xl border border-line bg-white p-5">
              <h2 className="text-sm font-bold text-ink">Catatan maintainer</h2>
              {testimonialNotice && (
                <p className="mt-2 text-[11px] font-semibold text-slate-600" role="status">{testimonialNotice}</p>
              )}
              <div className="mt-3 space-y-3">
                {profile.testimonials.map((t) => (
                  <blockquote key={t.id} className="border-l-2 border-brand-500 pl-3.5 text-xs leading-relaxed text-slate-700">
                    <p>&ldquo;{t.body}&rdquo;</p>
                    <footer className="mt-2 text-[11px] text-slate-500">
                      <span className="font-semibold text-ink">{t.author_name}</span> · {t.project_name} ({t.created_at})
                    </footer>
                    {!isOwner && (
                      <div className="mt-2">
                        <ReportButton user={viewer} targetType="testimonial" targetId={t.id > 0 ? t.id : undefined} label="testimoni ini" />
                      </div>
                    )}
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => hideTestimonial(t.id)}
                        className="mt-2 text-[11px] font-semibold text-rose-700 hover:underline"
                      >
                        Sembunyikan testimoni
                      </button>
                    )}
                  </blockquote>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
