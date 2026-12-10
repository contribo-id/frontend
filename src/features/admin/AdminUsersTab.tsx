import { useState, type FormEvent } from 'react';
import { api, ensureCsrfCookie, extractApiError } from '../../lib/api';

interface Props {
  onNotice: (notice: { kind: 'ok' | 'err'; text: string }) => void;
}

/**
 * Tab Pengguna di Panel Admin.
 * Kontrak API hanya menyediakan `PATCH /api/v1/admin/users/{id}` (suspend/pulihkan),
 * tanpa endpoint daftar pengguna. Karena itu admin memasukkan ID pengguna yang
 * didapat dari laporan/aktivitas; tidak ada tabel pengguna yang bisa ditampilkan.
 */
export default function AdminUsersTab({ onNotice }: Props) {
  const [userId, setUserId] = useState('');
  const [suspended, setSuspended] = useState(true);
  const [busy, setBusy] = useState(false);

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
    } catch (err) {
      onNotice({ kind: 'err', text: extractApiError(err, 'Gagal mengubah status pengguna.') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-6 max-w-2xl">
      <div className="rounded-2xl border border-line bg-white p-6">
        <h2 className="text-base font-bold text-ink">Suspend atau pulihkan akun</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          API belum menyediakan daftar pengguna. Masukkan ID pengguna (bukan username) yang tertera pada laporan
          moderasi atau data internal. Tindakan ini langsung berlaku di production.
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
    </section>
  );
}
