import axios from 'axios';
import { useCallback, useEffect, useState } from 'react';
import { api, extractApiError } from '../../lib/api';

interface HealthPayload {
  status: 'ok' | 'degraded' | 'down' | string;
  checks?: Record<string, string>;
  last_webhook_at?: string | null;
}

const CHECK_LABELS: Record<string, string> = {
  database: 'Database',
  scheduler: 'Scheduler',
  queue: 'Queue',
  webhook: 'Webhook GitHub',
};

/**
 * Halaman Status (`/status`) membaca `GET /api/v1/health`.
 * Endpoint mengembalikan 503 saat database/scheduler/queue gagal, jadi body error
 * tetap dipakai supaya pengguna melihat komponen mana yang bermasalah.
 */
export default function StatusPage() {
  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<HealthPayload>('/api/v1/health');
      setHealth(res.data);
    } catch (err) {
      if (axios.isAxiosError<HealthPayload>(err) && err.response?.data) {
        setHealth(err.response.data);
        setError('Sebagian layanan sedang bermasalah.');
      } else {
        setHealth(null);
        setError(extractApiError(err, 'Status layanan belum bisa dimuat.'));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const isOk = health?.status === 'ok';
  const checks = Object.entries(health?.checks ?? {});

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 md:py-14">
      <div className="border-b border-line pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-600">Status layanan</p>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Apakah Contribo sedang berjalan?</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Status ini diambil langsung dari health endpoint API, bukan halaman statis. Muat ulang untuk memeriksa kembali.
        </p>
      </div>

      {loading ? (
        <div className="mt-8 h-40 animate-pulse rounded-2xl border border-line bg-white" aria-label="Memuat status" />
      ) : !health ? (
        <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center">
          <p className="text-sm font-bold text-rose-900">API tidak dapat dihubungi.</p>
          <p className="mt-1 text-sm text-rose-800">{error}</p>
          <button
            type="button"
            onClick={load}
            className="mt-5 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            Coba lagi
          </button>
        </div>
      ) : (
        <>
          <div
            className={`mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-4 ${
              isOk ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className={`h-3 w-3 rounded-full ${isOk ? 'bg-emerald-500' : 'bg-amber-500'}`} aria-hidden="true" />
              <div>
                <p className={`text-sm font-bold ${isOk ? 'text-emerald-900' : 'text-amber-900'}`}>
                  {isOk ? 'Semua sistem normal' : 'Ada layanan yang terganggu'}
                </p>
                <p className="font-mono text-[11px] uppercase tracking-wide text-slate-600">status: {health.status}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={load}
              className="rounded-lg border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-slate-400"
            >
              Muat ulang
            </button>
          </div>

          {error && <p className="mt-3 text-xs font-semibold text-amber-800">{error}</p>}

          <div className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
            {checks.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">Rincian komponen tidak dikirim API.</p>
            ) : (
              checks.map(([key, value]) => {
                const ok = value === 'ok';
                return (
                  <div key={key} className="flex items-center justify-between gap-3 px-5 py-4">
                    <p className="text-sm font-semibold text-ink">{CHECK_LABELS[key] ?? key}</p>
                    <span className={`font-mono text-xs font-semibold ${ok ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {ok ? 'normal' : value}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {health.last_webhook_at && (
            <p className="mt-4 text-xs text-slate-500">
              Webhook GitHub terakhir diterima:{' '}
              {new Date(health.last_webhook_at).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
            </p>
          )}
        </>
      )}
    </div>
  );
}
