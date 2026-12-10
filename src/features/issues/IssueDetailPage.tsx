import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import type { AuthUser } from '../auth/types';
import { GitHubIcon, IssueIcon } from '../landing/components/Icons';
import { api, extractApiError } from '../../lib/api';
import { Link, navigate } from '../../lib/router';
import { CLAIM_DURATION_DAYS, DIFFICULTY_LABEL, type DifficultyLevel } from '../projects/types';

interface ApiIssueDetail {
  id: number;
  number: number;
  title: string;
  body?: string | null;
  summary?: string | null;
  state?: string;
  difficulty?: DifficultyLevel | null;
  good_first_issue?: boolean;
  labels?: string[];
  url?: string;
  github_url?: string;
  is_claimed?: boolean;
  claimed_by?: string | null;
  project?: { slug?: string; title?: string } | string | null;
}

interface Props {
  id: string;
  user: AuthUser | null;
  claimedIssueIds: number[];
  onClaimIssue: (issueId: number, isLive: boolean) => Promise<{ ok: boolean; message: string }>;
  onReleaseIssue: (issueId: number, isLive: boolean) => Promise<{ ok: boolean; message: string }>;
}

/**
 * Halaman detail issue (`/issues/:id`) dari `GET /api/v1/issues/{id}`.
 * Klaim dan lepas klaim memakai endpoint yang sama dengan halaman project.
 */
export default function IssueDetailPage({ id, user, claimedIssueIds, onClaimIssue, onReleaseIssue }: Props) {
  const [issue, setIssue] = useState<ApiIssueDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const res = await api.get<{ data: ApiIssueDetail }>(`/api/v1/issues/${encodeURIComponent(id)}`);
      setIssue(res.data.data);
    } catch (err) {
      setIssue(null);
      setNotFound(axios.isAxiosError(err) && err.response?.status === 404);
      setError(extractApiError(err, 'Issue belum bisa dimuat.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const claim = async () => {
    if (!issue) return;
    if (!user) {
      navigate('/login?reason=claim');
      return;
    }
    setBusy(true);
    const result = await onClaimIssue(issue.id, true);
    setBusy(false);
    setNotice(result.ok ? `Issue #${issue.number} berhasil diklaim (${CLAIM_DURATION_DAYS} hari).` : result.message);
  };

  const release = async () => {
    if (!issue) return;
    setBusy(true);
    const result = await onReleaseIssue(issue.id, true);
    setBusy(false);
    setNotice(result.ok ? `Klaim issue #${issue.number} dilepas.` : result.message);
  };

  if (loading) {
    return <div className="mx-auto max-w-3xl px-5 py-16 text-center text-sm text-slate-500">Memuat issue...</div>;
  }

  if (!issue) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-slate-500">
          {notFound ? '404 · Issue tidak ditemukan' : 'Gagal memuat'}
        </p>
        <h1 className="mt-3 text-2xl font-extrabold text-ink">
          {notFound ? 'Issue ini tidak tersedia.' : 'Issue belum bisa dimuat.'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <div className="mt-6 flex justify-center gap-3">
          {!notFound && (
            <button type="button" onClick={load} className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">
              Coba lagi
            </button>
          )}
          <Link to="/projects" className="rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:border-slate-400">
            Katalog project
          </Link>
        </div>
      </div>
    );
  }

  const projectSlug = typeof issue.project === 'string' ? null : issue.project?.slug;
  const projectTitle = typeof issue.project === 'string' ? issue.project : issue.project?.title;
  const githubUrl = issue.github_url ?? issue.url;
  const claimedByMe = claimedIssueIds.includes(issue.id);
  const claimedByOther = !claimedByMe && Boolean(issue.is_claimed ?? issue.claimed_by);
  const labels = issue.labels ?? [];

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 md:py-14">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
        <Link to="/projects" className="hover:text-ink">Projects</Link>
        {projectSlug && (
          <>
            <span>/</span>
            <Link to={`/projects/${projectSlug}`} className="hover:text-ink">{projectTitle ?? projectSlug}</Link>
          </>
        )}
        <span>/</span>
        <span className="text-ink">Issue #{issue.number}</span>
      </nav>

      <article className="mt-5 rounded-2xl border border-line bg-white p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 font-mono font-semibold text-ink">
            <IssueIcon size={14} className="text-emerald-600" /> #{issue.number}
          </span>
          {issue.difficulty && <span>· Level {DIFFICULTY_LABEL[issue.difficulty]}</span>}
          {issue.good_first_issue && <span className="font-mono font-semibold text-emerald-700">· good first issue</span>}
          {issue.state && <span className="font-mono">· {issue.state}</span>}
        </div>

        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">{issue.title}</h1>
        {(issue.summary || issue.body) && (
          <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-slate-700">
            {issue.body ?? issue.summary}
          </p>
        )}

        {labels.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {labels.map((label) => (
              <li key={label} className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] text-slate-600">
                {label}
              </li>
            ))}
          </ul>
        )}

        {notice && (
          <div role="status" className="mt-4 rounded-xl border border-line bg-paper px-4 py-3 text-sm text-slate-700">
            {notice}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          {githubUrl ? (
            <a href={githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-ink">
              <GitHubIcon size={15} /> Lihat issue di GitHub
            </a>
          ) : (
            <span />
          )}

          {claimedByMe ? (
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-semibold text-brand-700">Diklaim olehmu</span>
              <button
                type="button"
                onClick={release}
                disabled={busy}
                className="rounded-lg border border-line bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 disabled:opacity-50"
              >
                {busy ? 'Memproses...' : 'Lepas klaim'}
              </button>
            </div>
          ) : claimedByOther ? (
            <span className="font-mono text-xs text-slate-500">Sedang diklaim kontributor lain</span>
          ) : (
            <button
              type="button"
              onClick={claim}
              disabled={busy}
              className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50"
            >
              {busy ? 'Memproses...' : user ? 'Ambil issue' : 'Masuk untuk mengambil issue'}
            </button>
          )}
        </div>
      </article>

      {projectSlug && (
        <p className="mt-4 text-sm text-slate-600">
          Diskusikan issue ini di{' '}
          <Link to={`/projects/${projectSlug}?tab=diskusi`} className="font-semibold text-brand-700 hover:underline">
            forum {projectTitle ?? projectSlug}
          </Link>
          .
        </p>
      )}
    </div>
  );
}
