import { useCallback, useEffect, useState } from 'react';
import type { AuthUser } from '../auth/types';
import { api, ensureCsrfCookie, extractApiError } from '../../lib/api';
import { Link } from '../../lib/router';

interface ApiNotification {
  id: string;
  message?: string;
  title?: string;
  body?: string;
  url?: string;
  read_at: string | null;
  created_at: string;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/**
 * Halaman Notifikasi (`/notifications`).
 * Menampilkan seluruh notifikasi pengguna dan menandainya sudah dibaca lewat
 * `POST /api/v1/me/notifications/{id}/read` atau `POST /api/v1/me/notifications/read-all`.
 */
export default function NotificationsPage({ user }: { user: AuthUser | null }) {
  const [items, setItems] = useState<ApiNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ data: ApiNotification[]; meta?: { unread?: number } }>('/api/v1/me/notifications');
      const rows = res.data.data ?? [];
      setItems(rows);
      setUnread(res.data.meta?.unread ?? rows.filter((n) => !n.read_at).length);
    } catch (err) {
      setError(extractApiError(err, 'Notifikasi belum bisa dimuat.'));
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const markOne = async (item: ApiNotification) => {
    if (item.read_at || busy) return;
    setBusy(true);
    try {
      await ensureCsrfCookie();
      await api.post(`/api/v1/me/notifications/${encodeURIComponent(item.id)}/read`);
      setItems((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, read_at: new Date().toISOString() } : n)),
      );
      setUnread((n) => Math.max(0, n - 1));
    } catch (err) {
      setError(extractApiError(err, 'Gagal menandai notifikasi.'));
    } finally {
      setBusy(false);
    }
  };

  const markAll = async () => {
    if (busy || unread === 0) return;
    setBusy(true);
    try {
      await ensureCsrfCookie();
      await api.post('/api/v1/me/notifications/read-all');
      const now = new Date().toISOString();
      setItems((prev) => prev.map((n) => (n.read_at ? n : { ...n, read_at: now })));
      setUnread(0);
    } catch (err) {
      setError(extractApiError(err, 'Gagal menandai semua notifikasi.'));
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-slate-500">Perlu masuk</p>
        <h1 className="mt-2.5 text-2xl font-extrabold text-ink">Masuk untuk melihat notifikasi.</h1>
        <p className="mt-2 text-sm text-slate-600">Pembaruan klaim, review PR, dan aktivitas kontribusimu akan muncul di sini.</p>
        <Link to="/login" className="mt-6 inline-block rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600">
          Masuk dengan GitHub
        </Link>
      </div>
    );
  }

  const visible = filter === 'unread' ? items.filter((n) => !n.read_at) : items;

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-600">Notifikasi</p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Pembaruan kontribusimu.</h1>
          <p className="mt-2 text-sm text-slate-600">
            {unread > 0 ? `${unread} notifikasi belum dibaca.` : 'Semua notifikasi sudah dibaca.'}
          </p>
        </div>
        <button
          type="button"
          onClick={markAll}
          disabled={busy || unread === 0}
          className="rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-slate-400 disabled:opacity-50"
        >
          Tandai semua dibaca
        </button>
      </div>

      <div className="mt-5 flex gap-2">
        {([
          ['all', `Semua (${items.length})`],
          ['unread', `Belum dibaca (${unread})`],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === id ? 'border-ink bg-ink text-white' : 'border-line bg-white text-slate-700 hover:border-slate-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-white">
        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500">Memuat notifikasi...</p>
        ) : visible.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-ink">
              {filter === 'unread' ? 'Tidak ada notifikasi yang belum dibaca.' : 'Belum ada notifikasi.'}
            </p>
            <p className="mt-1 text-xs text-slate-500">Notifikasi muncul saat klaim, PR, atau diskusimu mendapat pembaruan.</p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {visible.map((n) => {
              const content = (
                <>
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read_at ? 'bg-slate-200' : 'bg-brand-600'}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">{n.title ?? n.message ?? 'Pembaruan'}</span>
                    {n.body && <span className="mt-0.5 block text-sm text-slate-600">{n.body}</span>}
                    <span className="mt-1 block font-mono text-[11px] text-slate-500">{formatTime(n.created_at)}</span>
                  </span>
                </>
              );
              return (
                <li key={n.id} className={n.read_at ? 'bg-white' : 'bg-brand-50/40'}>
                  {n.url ? (
                    <a
                      href={n.url}
                      onClick={() => markOne(n)}
                      className="flex items-start gap-3 px-5 py-4 transition hover:bg-paper"
                    >
                      {content}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => markOne(n)}
                      className="flex w-full items-start gap-3 px-5 py-4 text-left transition hover:bg-paper"
                    >
                      {content}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
