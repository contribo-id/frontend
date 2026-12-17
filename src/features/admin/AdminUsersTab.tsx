import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ensureCsrfCookie, extractApiError } from '../../lib/api';

interface AdminUser {
  id: number;
  github_login: string | null;
  name: string | null;
  role: 'user' | 'admin';
  onboarded: boolean;
  suspended_at: string | null;
  created_at: string;
  maintained_projects_count: number;
  followed_projects_count: number;
}

interface Props {
  onNotice: (notice: { kind: 'ok' | 'err'; text: string }) => void;
}

/**
 * Tab Pengguna di Panel Admin.
 * Daftar akun untuk pemantauan admin, dengan aksi suspend/pulihkan.
 * Angka ringkasan pengguna ada di tab Dashboard.
 */
export default function AdminUsersTab({ onNotice }: Props) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [userId, setUserId] = useState('');
  const [suspended, setSuspended] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    setLoadError(null);
    try {
      const usersRes = await api.get<{ data: AdminUser[]; meta?: { last_page?: number } }>(`/api/v1/admin/users?page=${page}`);
      setUsers(usersRes.data.data ?? []);
      setLastPage(usersRes.data.meta?.last_page ?? 1);
    } catch (err) {
      setLoadError(extractApiError(err, 'Data pengguna belum bisa dimuat.'));
    } finally {
      setLoadingUsers(false);
    }
  }, [page]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const id = Number(userId);
    if (!Number.isInteger(id) || id <= 0) {
      onNotice({ kind: 'err', text: 'Masukkan ID pengguna berupa angka positif.' });
      return;
    }
    setBusy(true);
    try {
      await ensureCsrfCookie();
      await api.patch(`/api/v1/admin/users/${id}`, { suspended });
      onNotice({
        kind: 'ok',
        text: suspended
          ? `Pengguna #${id} ditangguhkan. Kontennya tetap dapat ditinjau lewat laporan.`
          : `Pengguna #${id} dipulihkan.`,
      });
      setUserId('');
      await loadUsers();
    } catch (err) {
      onNotice({ kind: 'err', text: extractApiError(err, 'Gagal mengubah status pengguna.') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6">
      <div className="overflow-hidden rounded-2xl border border-line bg-white">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-ink">Daftar pengguna</h2>
            <p className="mt-1 text-xs text-slate-500">
              Data akun yang terdaftar
            </p>
          </div>
          <button type="button" onClick={loadUsers} disabled={loadingUsers} className="text-xs font-semibold text-brand-700 hover:underline disabled:opacity-50">
            Muat ulang
          </button>
        </div>
        {loadError ? (
          <div className="p-5">
            <p role="alert" className="text-sm text-rose-700">{loadError}</p>
            <button type="button" onClick={loadUsers} className="mt-3 text-xs font-semibold text-brand-700 hover:underline">Coba lagi</button>
          </div>
        ) : loadingUsers ? (
          <p className="p-6 text-center text-sm text-slate-500">Memuat daftar pengguna...</p>
        ) : users.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">Belum ada pengguna terdaftar.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="bg-paper text-[10px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Pengguna</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Onboarding</th>
                  <th className="px-4 py-3">Proyek / follow</th>
                  <th className="px-4 py-3">Terdaftar</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-ink">{user.name || user.github_login || 'Admin'}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                        {user.github_login ? `@${user.github_login}` : 'tanpa GitHub'} · #{user.id}
                      </p>
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-700">{user.role}</td>
                    <td className="px-4 py-3 text-slate-700">{user.onboarded ? 'Selesai' : 'Belum'}</td>
                    <td className="px-4 py-3 text-slate-700">{user.maintained_projects_count} / {user.followed_projects_count}</td>
                    <td className="px-4 py-3 text-slate-700">{new Date(user.created_at).toLocaleDateString('id-ID')}</td>
                    <td className="px-4 py-3">
                      <span className={user.suspended_at ? 'font-semibold text-rose-700' : 'text-emerald-700'}>
                        {user.suspended_at ? 'Disuspend' : 'Aktif'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {lastPage > 1 && (
          <div className="flex items-center justify-between border-t border-line px-5 py-3">
            <span className="font-mono text-xs text-slate-500">Halaman {page} dari {lastPage}</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Sebelumnya</button>
              <button type="button" disabled={page >= lastPage} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold disabled:opacity-40">Berikutnya</button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 max-w-2xl">
      <div className="rounded-2xl border border-line bg-white p-6">
        <h2 className="text-base font-bold text-ink">Suspend atau pulihkan akun</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Masukkan ID pengguna (bukan username) dari daftar di atas. Tindakan suspend langsung mencabut akses akun.
        </p>

        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="admin-user-id" className="block text-xs font-semibold text-ink">ID pengguna</label>
            <input
              id="admin-user-id"
              type="number"
              min={1}
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="Contoh: 42"
              className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 font-mono text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
              required
            />
          </div>

          <fieldset>
            <legend className="text-xs font-semibold text-ink">Tindakan</legend>
            <div className="mt-2 flex gap-2">
              {([
                [true, 'Suspend'],
                [false, 'Pulihkan'],
              ] as const).map(([value, label]) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={suspended === value}
                  onClick={() => setSuspended(value)}
                  className={`rounded-lg border px-4 py-2 text-xs font-semibold transition ${
                    suspended === value ? 'border-ink bg-ink text-white' : 'border-line bg-white text-slate-700 hover:border-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={busy}
            className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition disabled:opacity-50 ${
              suspended ? 'bg-rose-700 hover:bg-rose-800' : 'bg-ink hover:bg-brand-600'
            }`}
          >
            {busy ? 'Memproses...' : suspended ? 'Suspend pengguna' : 'Pulihkan pengguna'}
          </button>
        </form>
      </div>

      <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">
        Suspensi mencabut akses akun, tetapi tidak menghapus kontribusinya. Gunakan tindakan ini setelah laporan
        diverifikasi, bukan sebagai hukuman otomatis.
      </div>
      </div>
    </section>
  );
}
