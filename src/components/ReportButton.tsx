import { useState, type FormEvent } from 'react';
import type { AuthUser } from '../features/auth/types';
import { api, ensureCsrfCookie, extractApiError } from '../lib/api';

/** Jenis konten yang boleh dilaporkan (sama dengan `ReportController::TARGETS` di backend). */
export type ReportTargetType = 'thread' | 'reply' | 'testimonial' | 'project' | 'user';

const REASONS = [
  { id: 'spam', label: 'Spam atau promosi' },
  { id: 'abuse', label: 'Kata kasar atau pelecehan' },
  { id: 'plagiarism', label: 'Plagiat' },
  { id: 'inappropriate', label: 'Tidak pantas' },
  { id: 'other', label: 'Lainnya' },
] as const;

type ReasonId = (typeof REASONS)[number]['id'];

interface Props {
  user: AuthUser | null;
  targetType: ReportTargetType;
  targetId: number | undefined;
  /** Nama konten untuk teks konfirmasi, mis. "thread ini" atau "profil ini". */
  label: string;
}

/**
 * Tombol "Laporkan" dengan form kecil di tempat (`POST /api/v1/reports`).
 * Laporan masuk ke antrean moderasi admin. Hanya tampil untuk user yang sudah onboarding,
 * karena backend menolak laporan dari akun yang belum onboarding.
 */
export default function ReportButton({ user, targetType, targetId, label }: Props) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReasonId>('spam');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  if (!user || !user.onboarded || !targetId) return null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      await ensureCsrfCookie();
      await api.post('/api/v1/reports', {
        target_type: targetType,
        target_id: targetId,
        reason,
        details: details.trim() || undefined,
      });
      setMessage({ kind: 'ok', text: `Laporan untuk ${label} diterima dan masuk antrean moderasi admin.` });
      setOpen(false);
      setDetails('');
    } catch (err) {
      setMessage({ kind: 'err', text: extractApiError(err, 'Gagal mengirim laporan.') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="text-xs">
      {message?.kind === 'ok' ? (
        <p role="status" className="font-semibold text-emerald-800">{message.text}</p>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="font-semibold text-slate-500 hover:text-rose-700 hover:underline"
        >
          {open ? 'Batal melaporkan' : 'Laporkan'}
        </button>
      )}

      {open && (
        <form onSubmit={submit} className="mt-2 space-y-2 rounded-xl border border-line bg-paper p-3">
          <p className="font-bold text-ink">Laporkan {label}</p>
          <label className="block font-semibold text-slate-700">
            Alasan
            <select
              value={reason}
              onChange={(event) => setReason(event.target.value as ReasonId)}
              className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-2 font-normal outline-none focus:border-brand-500"
            >
              {REASONS.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </label>
          <label className="block font-semibold text-slate-700">
            Keterangan (opsional)
            <textarea
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              maxLength={1000}
              rows={3}
              className="mt-1 w-full rounded-lg border border-line bg-white px-2.5 py-2 font-normal outline-none focus:border-brand-500"
            />
          </label>
          {message?.kind === 'err' && <p role="alert" className="font-semibold text-rose-700">{message.text}</p>}
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-ink px-3 py-2 font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50"
          >
            {busy ? 'Mengirim...' : 'Kirim laporan'}
          </button>
        </form>
      )}
    </div>
  );
}
