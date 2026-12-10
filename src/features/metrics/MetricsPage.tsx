import { useCallback, useEffect, useState } from 'react';
import { api, extractApiError } from '../../lib/api';
import { Link } from '../../lib/router';

type MetricPayload = Record<string, unknown>;

interface ActivityEntry {
  date: string;
  count: number;
}

function readNumber(payload: MetricPayload, keys: string[]): number {
  for (const key of keys) {
    const value = payload[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return 0;
}

function readHeatmap(payload: MetricPayload): ActivityEntry[] {
  const raw = payload.heatmap ?? payload.activity;
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((row): row is ActivityEntry => {
      if (!row || typeof row !== 'object') return false;
      const r = row as Record<string, unknown>;
      return typeof r.date === 'string' && typeof r.count === 'number';
    })
    .slice(-84);
}

const CELL: Record<number, string> = {
  0: 'bg-slate-100',
  1: 'bg-brand-100',
  2: 'bg-brand-300',
  3: 'bg-brand-600',
};

/**
 * Halaman Metrik (`/metrics`).
 * Membaca `GET /api/v1/metrics`: jumlah kontributor, PR merged/open, issue terbuka,
 * dan heatmap aktivitas bila backend menyediakannya.
 */
export default function MetricsPage() {
  const [data, setData] = useState<MetricPayload | null>(null);
  const [heatmap, setHeatmap] = useState<ActivityEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ data: MetricPayload }>('/api/v1/metrics');
      const payload = res.data.data ?? {};
      setData(payload);
      setHeatmap(readHeatmap(payload));
    } catch (err) {
      setData(null);
      setHeatmap([]);
      setError(extractApiError(err, 'Metrik belum bisa dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cards = data
    ? [
        { label: 'Kontributor', value: readNumber(data, ['contributors', 'total_contributors', 'contributor_count']) },
        { label: 'PR merged', value: readNumber(data, ['merged_pull_requests', 'merged_prs', 'merged']) },
        { label: 'PR terbuka', value: readNumber(data, ['open_pull_requests', 'open_prs', 'open']) },
        { label: 'Issue terbuka', value: readNumber(data, ['open_issues', 'open_issue_count']) },
        { label: 'Project aktif', value: readNumber(data, ['projects', 'active_projects', 'project_count']) },
        { label: 'Kontribusi terverifikasi', value: readNumber(data, ['verified_contributions', 'verified_count']) },
      ]
    : [];

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:py-14">
      <div className="border-b border-line pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-600">Metrik komunitas</p>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Angka yang bisa diperiksa.</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          Metrik dihitung dari data contribution yang tersimpan di Contribo. Setiap kontribusi terverifikasi tertaut ke
          pull request aslinya, jadi angka ini bisa ditelusuri.
        </p>
      </div>

      {loading ? (
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Memuat metrik">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      ) : !data ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <p className="text-sm font-semibold text-ink">Metrik belum tersedia.</p>
          <p className="mt-1.5 text-sm text-slate-600">{error}</p>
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
          <dl className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => (
              <div key={card.label} className="rounded-2xl border border-line bg-white p-5">
                <dt className="font-mono text-[11px] uppercase tracking-wide text-slate-500">{card.label}</dt>
                <dd className="mt-2 text-3xl font-extrabold tracking-tight text-ink">{card.value.toLocaleString('id-ID')}</dd>
              </div>
            ))}
          </dl>

          <section className="mt-8 rounded-2xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-ink">Aktivitas 12 minggu terakhir</h2>
                <p className="mt-0.5 text-xs text-slate-500">Jumlah kontribusi terverifikasi per hari.</p>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-500">
                Sedikit
                {[0, 1, 2, 3].map((level) => (
                  <span key={level} className={`h-3 w-3 rounded-sm ${CELL[level]}`} />
                ))}
                Banyak
              </div>
            </div>
            {heatmap.length === 0 ? (
              <p className="mt-6 rounded-xl border border-dashed border-line bg-paper px-4 py-8 text-center text-sm text-slate-500">
                Data aktivitas harian belum tersedia.
              </p>
            ) : (
              <div className="mt-4 flex flex-wrap gap-1" role="img" aria-label="Heatmap aktivitas kontribusi">
                {heatmap.map((entry) => (
                  <span
                    key={entry.date}
                    title={`${entry.date}: ${entry.count} kontribusi`}
                    className={`h-3.5 w-3.5 rounded-sm ${CELL[Math.min(3, entry.count)]}`}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <p className="mt-6 text-sm text-slate-600">
        Ingin masuk hitungan?{' '}
        <Link to="/projects" className="font-semibold text-brand-700 hover:underline">
          Ambil issue pertamamu
        </Link>
        .
      </p>
    </div>
  );
}
