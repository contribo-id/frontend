import { useCallback, useEffect, useState, type FormEvent } from 'react';
import axios from 'axios';
import type { AuthUser } from '../auth/types';
import { api, ensureCsrfCookie, extractApiError } from '../../lib/api';
import ReportButton from '../../components/ReportButton';
import { Link, navigate } from '../../lib/router';

interface ApiReplyNode {
  id: number;
  body: string | null;
  author: string | null;
  author_login?: string | null;
  hidden: boolean;
  created_at: string;
  replies?: ApiReplyNode[];
}

interface ThreadDetail {
  id: number;
  title: string;
  body: string;
  author?: string | null;
  author_login?: string | null;
  is_locked?: boolean;
  created_at?: string;
  project?: { id?: number; slug?: string; title?: string } | null;
  replies?: ApiReplyNode[];
}

interface ReplyRow {
  id: number;
  /** Kedalaman balasan (0 = langsung ke thread); dipakai untuk menjorokkan balasan bertingkat. */
  depth: number;
  author: string;
  authorLogin: string;
  body: string;
  created_at: string;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function flatten(nodes: ApiReplyNode[]): ReplyRow[] {
  const rows: ReplyRow[] = [];
  const walk = (list: ApiReplyNode[], depth: number) => {
    for (const node of list) {
      rows.push({
        id: node.id,
        depth,
        author: node.hidden ? 'tersembunyi' : node.author ?? 'pengguna',
        authorLogin: node.author_login ?? node.author ?? '',
        body: node.hidden ? '[Balasan disembunyikan moderator]' : node.body ?? '',
        created_at: node.created_at,
      });
      if (node.replies?.length) walk(node.replies, depth + 1);
    }
  };
  walk(nodes, 0);
  return rows;
}

/**
 * Halaman permalink thread (`/threads/:id`).
 * Membaca `GET /api/v1/threads/{id}` dan mengirim balasan lewat
 * `POST /api/v1/threads/{id}/replies`.
 */
export default function ThreadPage({ id, user }: { id: string; user: AuthUser | null }) {
  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [replies, setReplies] = useState<ReplyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  /** Balasan yang sedang dibalas (mengirim `parent_id`); null = membalas thread langsung. */
  const [replyTo, setReplyTo] = useState<ReplyRow | null>(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const res = await api.get<{ data: ThreadDetail }>(`/api/v1/threads/${encodeURIComponent(id)}`);
      setThread(res.data.data);
      setReplies(flatten(res.data.data.replies ?? []));
    } catch (err) {
      setThread(null);
      setNotFound(axios.isAxiosError(err) && err.response?.status === 404);
      setError(extractApiError(err, 'Thread belum bisa dimuat.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const submitReply = async (e: FormEvent) => {
    e.preventDefault();
    const body = replyText.trim();
    if (!body || !thread || !user) return;
    setSending(true);
    setError(null);
    try {
      await ensureCsrfCookie();
      await api.post(`/api/v1/threads/${thread.id}/replies`, { body, ...(replyTo ? { parent_id: replyTo.id } : {}) });
      setReplyText('');
      setReplyTo(null);
      const detail = await api.get<{ data: ThreadDetail }>(`/api/v1/threads/${thread.id}`);
      setReplies(flatten(detail.data.data.replies ?? []));
    } catch (err) {
      setError(extractApiError(err, 'Gagal mengirim balasan.'));
    } finally {
      setSending(false);
    }
  };

  const toggleLocked = async () => {
    if (!thread) return;
    try {
      await ensureCsrfCookie();
      await api.patch(`/api/v1/threads/${thread.id}`, { is_locked: !thread.is_locked });
      setThread((prev) => prev ? { ...prev, is_locked: !prev.is_locked } : prev);
    } catch (err) {
      setError(extractApiError(err, 'Gagal mengubah status kunci thread.'));
    }
  };

  const deleteThread = async () => {
    if (!thread || !window.confirm('Sembunyikan thread ini?')) return;
    try {
      await ensureCsrfCookie();
      await api.delete(`/api/v1/threads/${thread.id}`);
      navigate('/forum');
    } catch (err) {
      setError(extractApiError(err, 'Gagal menyembunyikan thread.'));
    }
  };

  const deleteReply = async (replyId: number) => {
    if (!window.confirm('Sembunyikan balasan ini?')) return;
    try {
      await ensureCsrfCookie();
      await api.delete(`/api/v1/replies/${replyId}`);
      await load();
    } catch (err) {
      setError(extractApiError(err, 'Gagal menyembunyikan balasan.'));
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-3xl px-5 py-16 text-center text-sm text-slate-500">Memuat diskusi...</div>;
  }

  if (!thread) {
    return (
      <div className="mx-auto max-w-2xl px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-slate-500">
          {notFound ? '404 · Thread tidak ditemukan' : 'Gagal memuat'}
        </p>
        <h1 className="mt-3 text-2xl font-extrabold text-ink">
          {notFound ? 'Diskusi ini tidak tersedia.' : 'Diskusi belum bisa dimuat.'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <div className="mt-6 flex justify-center gap-3">
          {!notFound && (
            <button type="button" onClick={load} className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-600">
              Coba lagi
            </button>
          )}
          <Link to="/forum" className="rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:border-slate-400">
            Kembali ke forum
          </Link>
        </div>
      </div>
    );
  }

  const projectSlug = thread.project?.slug;
  const canModerate = Boolean(user && (
    user.role === 'admin' ||
    (thread.project?.id !== undefined && user.maintained_project_ids.includes(thread.project.id))
  ));

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 md:py-14">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
        <Link to="/forum" className="hover:text-ink">Forum</Link>
        {projectSlug && (
          <>
            <span>/</span>
            <Link to={`/projects/${projectSlug}?tab=diskusi`} className="hover:text-ink">
              {thread.project?.title ?? projectSlug}
            </Link>
          </>
        )}
      </nav>

      <article className="mt-5 rounded-2xl border border-line bg-white p-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{thread.title}</h1>
        <p className="mt-1 font-mono text-xs text-slate-500">
          @{thread.author ?? 'pengguna'}
          {thread.created_at && ` · ${formatDate(thread.created_at)}`}
          {thread.is_locked && ' · Dikunci'}
        </p>
        <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-slate-700">{thread.body}</p>
        {user && (thread.author_login ?? thread.author)?.toLowerCase() !== user.login.toLowerCase() && (
          <div className="mt-4">
            <ReportButton user={user} targetType="thread" targetId={thread.id} label="thread ini" />
          </div>
        )}
        {user && (
          <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-line pt-3">
            {canModerate && (
              <button
                type="button"
                onClick={toggleLocked}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-400"
              >
                {thread.is_locked ? 'Buka kunci thread' : 'Kunci thread'}
              </button>
            )}
            {canModerate || (thread.author_login ?? thread.author)?.toLowerCase() === user.login.toLowerCase() ? (
              <button
                type="button"
                onClick={deleteThread}
                className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                Sembunyikan thread
              </button>
            ) : null}
          </div>
        )}
      </article>

      {error && (
        <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      <section className="mt-6" aria-labelledby="replies-heading">
        <h2 id="replies-heading" className="text-sm font-bold text-ink">
          {replies.length} balasan
        </h2>
        {replies.length === 0 ? (
          <p className="mt-3 rounded-xl border border-dashed border-line bg-white px-4 py-8 text-center text-sm text-slate-500">
            Belum ada balasan. Jadilah yang pertama membantu.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {replies.map((r) => (
              <li key={r.id} className="rounded-xl border border-line bg-white p-4" style={{ marginLeft: Math.min(r.depth, 4) * 20 }}>
                <p className="text-xs text-slate-500">
                  <span className="font-semibold text-ink">@{r.author}</span> · {formatDate(r.created_at)}
                </p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{r.body}</p>
                {user && !thread.is_locked && (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTo(r);
                        document.getElementById('reply-body')?.focus();
                      }}
                      className="text-xs font-semibold text-brand-700 hover:underline"
                    >
                      Balas
                    </button>
                  </div>
                )}
                {user && r.authorLogin.toLowerCase() !== user.login.toLowerCase() && (
                  <div className="mt-2">
                    <ReportButton user={user} targetType="reply" targetId={r.id} label="balasan ini" />
                  </div>
                )}
                {user && (canModerate || r.authorLogin.toLowerCase() === user.login.toLowerCase()) && (
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => deleteReply(r.id)}
                      className="text-xs font-semibold text-rose-700 hover:underline"
                    >
                      Sembunyikan balasan
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {thread.is_locked ? (
        <p className="mt-6 font-mono text-xs text-slate-500">Thread ini telah dikunci oleh maintainer.</p>
      ) : user ? (
        <form onSubmit={submitReply} className="mt-6 rounded-2xl border border-line bg-white p-4">
          <label htmlFor="reply-body" className="text-xs font-semibold text-ink">Balas sebagai @{user.login}</label>
          {replyTo && (
            <p className="mt-1.5 flex items-center justify-between gap-2 rounded-lg bg-paper px-3 py-2 text-xs text-slate-600">
              <span>Membalas <span className="font-semibold text-ink">@{replyTo.author}</span></span>
              <button type="button" onClick={() => setReplyTo(null)} className="font-semibold text-brand-700 hover:underline">Batal</button>
            </p>
          )}
          <textarea
            id="reply-body"
            rows={3}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Tulis balasan yang membantu..."
            className="mt-1.5 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
            required
          />
          <div className="mt-2 flex justify-end">
            <button
              type="submit"
              disabled={sending}
              className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50"
            >
              {sending ? 'Mengirim...' : 'Kirim balasan'}
            </button>
          </div>
        </form>
      ) : (
        <p className="mt-6 rounded-xl border border-line bg-white px-4 py-3 text-sm text-slate-600">
          <Link to="/login" className="font-semibold text-brand-600 hover:underline">Masuk dengan GitHub</Link> untuk ikut membalas.
        </p>
      )}
    </div>
  );
}
