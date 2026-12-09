import axios from 'axios';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { AuthUser } from '../../auth/types';
import { api, ensureCsrfCookie, extractApiError } from '../../../lib/api';
import { Link } from '../../../lib/router';

type KanbanColumn = 'todo' | 'doing' | 'review' | 'done';

interface KanbanTask {
  id: number;
  title: string;
  assignee: string | null;
  status: KanbanColumn;
}

interface Props {
  slug: string;
  isLive: boolean;
  user: AuthUser | null;
}

const COLUMNS: { id: KanbanColumn; label: string }[] = [
  { id: 'todo', label: 'To Do' },
  { id: 'doing', label: 'Doing' },
  { id: 'review', label: 'Review' },
  { id: 'done', label: 'Done' },
];

const DEMO_TASKS: KanbanTask[] = [
  { id: 1, title: 'Tampilkan status "Habis" pada tombol keranjang', assignee: null, status: 'todo' },
  { id: 2, title: 'Filter menu berdasarkan stan dan rentang harga', assignee: 'dimas-fe', status: 'doing' },
  { id: 3, title: 'Terapkan CSS variable untuk tema gelap kartu menu', assignee: 'alya-dev', status: 'review' },
  { id: 4, title: 'Perbaiki state tombol keranjang saat stok 0', assignee: 'alya-dev', status: 'done' },
];

/**
 * Tab Papan Kanban Tim (`GET/POST /api/v1/projects/{slug}/board|tasks`, `PATCH /api/v1/tasks/{id}`).
 * Di backend, papan Kanban hanya dapat diakses oleh anggota tim & maintainer proyek (`403` untuk non-tim).
 */
export default function ProjectKanbanTab({ slug, isLive, user }: Props) {
  const [tasks, setTasks] = useState<KanbanTask[]>(isLive ? [] : DEMO_TASKS);
  const [newTitle, setNewTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadBoard = useCallback(async () => {
    if (!isLive) {
      setTasks(DEMO_TASKS);
      setForbidden(false);
      return;
    }
    if (!user) {
      setTasks([]);
      setForbidden(true);
      return;
    }

    setLoading(true);
    setForbidden(false);
    setError(null);
    try {
      const res = await api.get<{ data: Record<KanbanColumn, KanbanTask[]> }>(
        `/api/v1/projects/${encodeURIComponent(slug)}/board`,
      );
      const grouped = res.data.data;
      const flat: KanbanTask[] = [
        ...(grouped.todo ?? []),
        ...(grouped.doing ?? []),
        ...(grouped.review ?? []),
        ...(grouped.done ?? []),
      ];
      setTasks(flat);
    } catch (err) {
      if (axios.isAxiosError(err) && (err.response?.status === 401 || err.response?.status === 403)) {
        setForbidden(true);
      } else {
        setError(extractApiError(err, 'Gagal memuat papan Kanban.'));
      }
    } finally {
      setLoading(false);
    }
  }, [isLive, slug, user]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  const moveTask = async (id: number, direction: -1 | 1) => {
    const order: KanbanColumn[] = ['todo', 'doing', 'review', 'done'];
    const current = tasks.find((t) => t.id === id);
    if (!current) return;
    const nextIdx = order.indexOf(current.status) + direction;
    if (nextIdx < 0 || nextIdx >= order.length) return;
    const nextStatus = order[nextIdx];

    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: nextStatus } : t)));
    if (!isLive) return;

    try {
      await ensureCsrfCookie();
      await api.patch(`/api/v1/tasks/${id}`, { status: nextStatus });
    } catch (err) {
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status: current.status } : t)));
      setError(extractApiError(err, 'Gagal memindahkan tugas.'));
    }
  };

  const addTask = async (e: FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || !user) return;
    setError(null);

    if (!isLive) {
      setTasks((prev) => [{ id: Date.now(), title, assignee: user.login, status: 'todo' }, ...prev]);
      setNewTitle('');
      return;
    }

    try {
      await ensureCsrfCookie();
      const res = await api.post<{ data: KanbanTask }>(`/api/v1/projects/${encodeURIComponent(slug)}/tasks`, {
        title,
        status: 'todo',
      });
      setTasks((prev) => [res.data.data, ...prev]);
      setNewTitle('');
    } catch (err) {
      setError(extractApiError(err, 'Gagal menambah tugas baru.'));
    }
  };

  if (forbidden) {
    return (
      <div className="rounded-2xl border border-line bg-white p-8 text-center">
        <p className="text-sm font-bold text-ink">Kanban khusus anggota tim proyek.</p>
        <p className="mt-1 text-xs text-slate-600">
          {user
            ? 'Hanya maintainer dan anggota tim yang ditetapkan pada proyek ini yang dapat membuka papan Kanban.'
            : 'Masuk dengan GitHub untuk melihat papan Kanban jika kamu anggota tim proyek ini.'}
        </p>
        {!user && (
          <Link
            to="/login"
            className="mt-4 inline-block rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600"
          >
            Masuk dengan GitHub
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-ink">Kanban tim</h2>
          <p className="mt-0.5 text-xs text-slate-500">Pelacakan tugas tim proyek dari To Do sampai Done.</p>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      {user && (
        <form onSubmit={addTask} className="flex gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Tambah tugas ke kolom To Do..."
            className="flex-1 rounded-lg border border-line bg-white px-3.5 py-2 text-sm text-ink focus:border-brand-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600"
          >
            Tambah
          </button>
        </form>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-slate-500">Memuat papan Kanban...</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col, colIdx) => {
            const items = tasks.filter((t) => t.status === col.id);
            return (
              <div key={col.id} className="flex flex-col rounded-xl border border-line bg-white p-3.5">
                <div className="flex items-center justify-between border-b border-line pb-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-ink">{col.label}</h3>
                  <span className="font-mono text-xs text-slate-400">{items.length}</span>
                </div>

                <div className="mt-3 space-y-2.5">
                  {items.length === 0 ? (
                    <p className="py-4 text-center text-xs text-slate-400">Kosong</p>
                  ) : (
                    items.map((task) => (
                      <article key={task.id} className="rounded-lg border border-line bg-paper p-3">
                        <p className="text-xs font-semibold leading-snug text-ink">{task.title}</p>
                        <p className="mt-1.5 font-mono text-[11px] text-slate-500">
                          {task.assignee ? `@${task.assignee}` : 'Belum ditugaskan'}
                        </p>

                        {user && (
                          <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2 text-[11px] font-semibold">
                            <button
                              type="button"
                              disabled={colIdx === 0}
                              onClick={() => moveTask(task.id, -1)}
                              className="text-slate-600 hover:text-ink disabled:opacity-30"
                            >
                              &larr; Mundur
                            </button>
                            <button
                              type="button"
                              disabled={colIdx === COLUMNS.length - 1}
                              onClick={() => moveTask(task.id, 1)}
                              className="text-brand-600 hover:text-brand-700 disabled:opacity-30"
                            >
                              Lanjut &rarr;
                            </button>
                          </div>
                        )}
                      </article>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
