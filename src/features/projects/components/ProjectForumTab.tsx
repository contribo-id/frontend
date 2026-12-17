import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { AuthUser } from '../../auth/types';
import { ForumIcon } from '../../landing/components/Icons';
import { api, fetchAllPages, ensureCsrfCookie, extractApiError } from '../../../lib/api';
import { Link } from '../../../lib/router';

interface ReplyItem {
  id: number;
  /** Kedalaman balasan bertingkat (0 = langsung ke thread). */
  depth: number;
  author: string;
  role?: string;
  body: string;
  time: string;
}

interface ThreadSummary {
  id: number;
  title: string;
  author: string;
  created_label: string;
  reply_count: number;
  is_locked?: boolean;
}

interface ApiReplyNode {
  id: number;
  body: string | null;
  author: string | null;
  hidden: boolean;
  created_at: string;
  replies?: ApiReplyNode[];
}

interface Props {
  slug: string;
  isLive: boolean;
  user: AuthUser | null;
}

function formatDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function flattenReplies(nodes: ApiReplyNode[]): ReplyItem[] {
  const out: ReplyItem[] = [];
  const walk = (list: ApiReplyNode[], depth: number) => {
    for (const r of list) {
      out.push({
        id: r.id,
        depth,
        author: r.hidden ? 'tersembunyi' : (r.author ?? 'pengguna'),
        body: r.hidden ? '[Balasan disembunyikan moderator]' : (r.body ?? ''),
        time: formatDate(r.created_at),
      });
      if (r.replies?.length) walk(r.replies, depth + 1);
    }
  };
  walk(nodes, 0);
  return out;
}

/**
 * Tab Forum Diskusi berutas per proyek.
 * Tersambung ke `GET/POST /api/v1/projects/{slug}/threads`, `GET /api/v1/threads/{id}`,
 * dan `POST /api/v1/threads/{id}/replies` untuk proyek live.
 */
export default function ProjectForumTab({ slug, isLive, user }: Props) {
  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [activeBody, setActiveBody] = useState<string>('');
  const [replies, setReplies] = useState<ReplyItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [replyText, setReplyText] = useState('');
  /** Balasan yang sedang dibalas (mengirim `parent_id`); null = membalas thread langsung. */
  const [replyTo, setReplyTo] = useState<ReplyItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // State laporan konten (`POST /api/v1/reports`)
  const [reportTarget, setReportTarget] = useState<{ type: 'thread' | 'reply'; id: number; label: string } | null>(null);
  const [reportReason, setReportReason] = useState<'spam' | 'abuse' | 'plagiarism' | 'inappropriate' | 'other'>('spam');
  const [reportDetails, setReportDetails] = useState('');
  const [reportNotice, setReportNotice] = useState<string | null>(null);

  const loadThreads = useCallback(async () => {
    if (!isLive) {
      setThreads([]);
      setSelectedId(null);
      setActiveBody('');
      setReplies([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { rows: threadRows } = await fetchAllPages<{ id: number; title: string; author: string | null; is_locked: boolean; reply_count: number; last_activity_at: string | null }>(`/api/v1/projects/${encodeURIComponent(slug)}/threads`);
      const list: ThreadSummary[] = threadRows.map((t) => ({
        id: t.id,
        title: t.title,
        author: t.author ?? 'pengguna',
        created_label: formatDate(t.last_activity_at),
        reply_count: t.reply_count,
        is_locked: t.is_locked,
      }));
      setThreads(list);
      setSelectedId((prev) => (prev && list.some((t) => t.id === prev) ? prev : (list[0]?.id ?? null)));
    } catch (err) {
      setError(extractApiError(err, 'Gagal memuat daftar diskusi.'));
    } finally {
      setLoading(false);
    }
  }, [isLive, slug]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  // Muat isi thread & balasan saat thread aktif dipilih.
  useEffect(() => {
    if (!isLive || !selectedId) return;
    let active = true;
    api
      .get<{ data: { body: string; replies: ApiReplyNode[] } }>(`/api/v1/threads/${selectedId}`)
      .then((res) => {
        if (!active) return;
        setActiveBody(res.data.data.body);
        setReplies(flattenReplies(res.data.data.replies ?? []));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isLive, selectedId]);

  const activeThread = threads.find((t) => t.id === selectedId) ?? null;

  const handleCreateThread = async (e: FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    const body = newBody.trim();
    if (!title || !body || !user) return;
    setError(null);

    if (!isLive) {
      setError('Proyek ini belum tersinkron ke backend, jadi thread belum bisa dibuat.');
      return;
    }

    setSubmitting(true);
    try {
      await ensureCsrfCookie();
      const res = await api.post<{ data: { id: number } }>(`/api/v1/projects/${encodeURIComponent(slug)}/threads`, {
        title,
        body,
      });
      setNewTitle('');
      setNewBody('');
      setShowNewForm(false);
      await loadThreads();
      setSelectedId(res.data.data.id);
    } catch (err) {
      setError(extractApiError(err, 'Gagal membuat thread baru.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (e: FormEvent) => {
    e.preventDefault();
    const body = replyText.trim();
    if (!body || !user || !activeThread) return;
    setError(null);

    if (!isLive) {
      setError('Proyek ini belum tersinkron ke backend, jadi balasan belum bisa dikirim.');
      return;
    }

    setSubmitting(true);
    try {
      await ensureCsrfCookie();
      await api.post(`/api/v1/threads/${activeThread.id}/replies`, { body, ...(replyTo ? { parent_id: replyTo.id } : {}) });
      setReplyText('');
      setReplyTo(null);
      const detail = await api.get<{ data: { body: string; replies: ApiReplyNode[] } }>(`/api/v1/threads/${activeThread.id}`);
      setReplies(flattenReplies(detail.data.data.replies ?? []));
      setThreads((prev) =>
        prev.map((t) => (t.id === activeThread.id ? { ...t, reply_count: t.reply_count + 1 } : t)),
      );
    } catch (err) {
      setError(extractApiError(err, 'Gagal mengirim balasan.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!reportTarget || !user) return;
    setError(null);
    if (!isLive) {
      setError('Proyek ini belum tersinkron ke backend, jadi laporan belum bisa dikirim.');
      return;
    }
    setSubmitting(true);
    try {
      await ensureCsrfCookie();
      await api.post('/api/v1/reports', {
        target_type: reportTarget.type,
        target_id: reportTarget.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });
      setReportNotice(`Laporan untuk ${reportTarget.label} diterima dan masuk antrean moderasi admin.`);
      setReportTarget(null);
      setReportDetails('');
    } catch (err) {
      setError(extractApiError(err, 'Gagal mengirim laporan.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-ink">Forum diskusi</h2>
          <p className="mt-0.5 text-xs text-slate-500">Tanya konteks kode, lapor progres, atau cari teman kolaborasi.</p>
        </div>

        {user ? (
          <button
            type="button"
            onClick={() => setShowNewForm((v) => !v)}
            className="rounded-lg bg-ink px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-brand-600"
          >
            {showNewForm ? 'Tutup form' : 'Buat thread baru'}
          </button>
        ) : (
          <Link to="/login" className="text-xs font-semibold text-brand-600 hover:underline">
            Masuk untuk membuat thread
          </Link>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      {reportNotice && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
          {reportNotice}
        </div>
      )}

      {reportTarget && user && (
        <form onSubmit={handleSubmitReport} className="enter space-y-3 rounded-2xl border border-amber-300 bg-white p-5">
          <p className="text-xs font-bold text-ink">Laporkan {reportTarget.label}</p>
          <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
            <select
              aria-label="Alasan laporan"
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value as typeof reportReason)}
              className="rounded-lg border border-line bg-paper px-3 py-2 text-xs font-semibold text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
            >
              <option value="spam">Spam</option>
              <option value="abuse">Pelecehan / tidak sopan</option>
              <option value="plagiarism">Plagiarisme</option>
              <option value="inappropriate">Konten tidak pantas</option>
              <option value="other">Lainnya</option>
            </select>
            <input
              type="text"
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Detail tambahan (opsional)..."
              className="rounded-lg border border-line bg-paper px-3 py-2 text-xs text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReportTarget(null)}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-ink"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-rose-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
            >
              Kirim laporan
            </button>
          </div>
        </form>
      )}

      {showNewForm && user && (
        <form onSubmit={handleCreateThread} className="enter space-y-3 rounded-2xl border border-line bg-white p-5">
          <div>
            <label className="block text-xs font-semibold text-ink" htmlFor="thread-title">Judul diskusi (min. 5 karakter)</label>
            <input
              id="thread-title"
              type="text"
              minLength={5}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Contoh: Cara menjalankan test lokal di Windows"
              className="mt-1.5 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink" htmlFor="thread-body">Pesan awal</label>
            <textarea
              id="thread-body"
              rows={3}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Jelaskan konteks atau nomor issue yang sedang dikerjakan..."
              className="mt-1.5 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-ink"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-ink px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50"
            >
              {submitting ? 'Mengirim...' : 'Kirim thread'}
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Memuat diskusi...</p>
        ) : threads.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Belum ada thread diskusi di proyek ini.</p>
        ) : (
          <>
            <div className="divide-y divide-line border-b border-line bg-paper/60">
              {threads.map((t) => {
                const on = t.id === activeThread?.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`flex w-full items-start justify-between gap-3 px-5 py-3.5 text-left transition ${
                      on ? 'bg-white' : 'hover:bg-white/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className={`text-sm font-bold ${on ? 'text-brand-700' : 'text-ink'}`}>{t.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        @{t.author} · {t.created_label}
                        {t.is_locked && ' · Dikunci'}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-slate-500">
                      <ForumIcon size={13} /> {t.reply_count}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeThread && (
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-ink">{activeThread.title}</h3>
                    <Link to={`/threads/${activeThread.id}`} className="mt-1 inline-block text-[11px] font-semibold text-brand-700 hover:underline">
                      Buka permalink diskusi
                    </Link>
                  </div>
                  {user && (
                    <button
                      type="button"
                      onClick={() => setReportTarget({ type: 'thread', id: activeThread.id, label: `thread "${activeThread.title}"` })}
                      className="shrink-0 text-[11px] font-semibold text-slate-400 hover:text-rose-700"
                    >
                      Laporkan
                    </button>
                  )}
                </div>
                {activeBody && (
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{activeBody}</p>
                )}

                {replies.length > 0 && (
                  <ul className="mt-5 space-y-4 border-t border-line pt-4">
                    {replies.map((r) => (
                      <li key={r.id} className="border-l-2 border-line pl-3.5" style={{ marginLeft: Math.min(r.depth, 4) * 16 }}>
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                          <p>
                            <span className="font-semibold text-ink">@{r.author}</span>
                            {r.role && <span className="ml-1.5 font-mono text-[11px] text-brand-700">· {r.role}</span>}
                            {r.time && <span className="ml-2">{r.time}</span>}
                          </p>
                          {user && (
                            <button
                              type="button"
                              onClick={() => setReportTarget({ type: 'reply', id: r.id, label: `balasan @${r.author}` })}
                              className="text-[11px] font-semibold text-slate-400 hover:text-rose-700"
                            >
                              Laporkan
                            </button>
                          )}
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{r.body}</p>
                        {user && !activeThread.is_locked && (
                          <button
                            type="button"
                            onClick={() => setReplyTo(r)}
                            className="mt-1 text-[11px] font-semibold text-brand-700 hover:underline"
                          >
                            Balas
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {activeThread.is_locked ? (
                  <p className="mt-5 border-t border-line pt-4 font-mono text-xs text-slate-500">
                    Thread ini telah dikunci oleh maintainer.
                  </p>
                ) : user ? (
                  <form onSubmit={handleReply} className="mt-5 flex gap-2 border-t border-line pt-4">
                    {replyTo && (
                      <button
                        type="button"
                        onClick={() => setReplyTo(null)}
                        title="Batal membalas, kirim sebagai balasan thread"
                        className="shrink-0 rounded-lg border border-line px-2.5 py-2 text-[11px] font-semibold text-slate-600 hover:border-slate-400"
                      >
                        @{replyTo.author} ✕
                      </button>
                    )}
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Balas sebagai @${user.login}...`}
                      className="flex-1 rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50"
                    >
                      Balas
                    </button>
                  </form>
                ) : (
                  <p className="mt-5 border-t border-line pt-4 text-xs text-slate-500">
                    <Link to="/login" className="font-semibold text-brand-600 hover:underline">
                      Masuk dengan GitHub
                    </Link>{' '}
                    untuk ikut membalas diskusi ini.
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
