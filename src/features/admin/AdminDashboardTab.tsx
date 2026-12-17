import { useCallback, useEffect, useState } from 'react';
import { api, extractApiError } from '../../lib/api';

/** Bentuk respons `GET /api/v1/admin/dashboard` (AdminDashboardController di backend). */
interface DashboardData {
  generated_at: string;
  window_days: number;
  users: {
    total: number;
    regular: number;
    admins: number;
    onboarded: number;
    suspended: number;
    new_7_days: number;
    new_30_days: number;
    active_30_days: number;
  };
  projects: {
    total: number;
    running: number;
    inactive: number;
    with_activity_30_days: number;
  };
  activity: {
    open_issues: number;
    open_pull_requests: number;
    opened_pull_requests_30_days: number;
    merged_pull_requests_30_days: number;
    contributors_30_days: number;
    active_claims: number;
    new_threads_30_days: number;
    new_replies_30_days: number;
    heatmap: { date: string; count: number }[];
  };
  moderation: {
    open_reports: number;
    pending_proposals: number;
  };
  running_projects: {
    slug: string;
    title: string;
    full_name: string;
    category: string;
    difficulty: string;
    open_issues: number;
    open_pull_requests: number;
    merged_pull_requests_30_days: number;
    followers: number;
    activities_30_days: number;
    last_activity_at: string | null;
  }[];
}

const number = (value: number) => value.toLocaleString('id-ID');

/** Kartu angka ringkas. */
function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-xl border border-line bg-white px-4 py-3">
      <dt className="font-mono text-[11px] uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-2xl font-extrabold text-ink">{number(value)}</dd>
      {hint && <p className="mt-0.5 text-[11px] text-slate-500">{hint}</p>}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6">
      <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600">{title}</h2>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{children}</dl>
    </div>
  );
}

/** Tanggal relatif sederhana untuk kolom "aktivitas terakhir". */
function lastSeen(iso: string | null): string {
  if (!iso) return 'belum ada';
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'hari ini';
  if (days === 1) return 'kemarin';
  return `${days} hari lalu`;
}

/** Grafik batang aktivitas GitHub per hari (project berjalan), tanpa library grafik. */
function ActivityBars({ heatmap }: { heatmap: DashboardData['activity']['heatmap'] }) {
  if (heatmap.length === 0) {
    return <p className="text-sm text-slate-500">Belum ada aktivitas GitHub yang tercatat.</p>;
  }
  const max = Math.max(...heatmap.map((d) => d.count));
  return (
    <div className="flex h-24 items-end gap-0.5" role="img" aria-label="Aktivitas GitHub per hari, 90 hari terakhir">
      {heatmap.map((day) => (
        <div
          key={day.date}
          title={`${new Date(day.date).toLocaleDateString('id-ID')}: ${day.count} aktivitas`}
          className="min-w-[3px] flex-1 rounded-t bg-brand-500"
          style={{ height: `${Math.max(6, (day.count / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}

/**
 * Tab Dashboard di Panel Admin: ringkasan jumlah user, project open source yang berjalan,
 * dan keaktifan platform. Hanya membaca dari `GET /api/v1/admin/dashboard`.
 */
export default function AdminDashboardTab() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ data: DashboardData }>('/api/v1/admin/dashboard');
      setData(res.data.data);
    } catch (err) {
      setError(extractApiError(err, 'Dashboard belum bisa dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <section className="mt-6 rounded-2xl border border-line bg-white p-5">
        <p role="alert" className="text-sm text-rose-700">{error}</p>
        <button type="button" onClick={load} className="mt-3 text-xs font-semibold text-brand-700 hover:underline">Coba lagi</button>
      </section>
    );
  }

  if (!data) {
    return <p className="mt-6 text-sm text-slate-500">{loading ? 'Memuat dashboard...' : 'Belum ada data.'}</p>;
  }

  const { users, projects, activity, moderation, running_projects: running } = data;
  const days = data.window_days;

  return (
    <section>
      <div className="mt-6 flex items-center justify-between">
        <p className="text-xs text-slate-500">
          Diperbarui {new Date(data.generated_at).toLocaleString('id-ID')} · jendela waktu {days} hari
        </p>
        <button type="button" onClick={load} disabled={loading} className="text-xs font-semibold text-brand-700 hover:underline disabled:opacity-50">
          Muat ulang
        </button>
      </div>

      <Group title="Pengguna">
        <Stat label="Total akun" value={users.total} hint={`${number(users.regular)} user · ${number(users.admins)} admin`} />
        <Stat label={`Aktif · ${days} hari`} value={users.active_30_days} hint="klaim, PR, atau forum" />
        <Stat label={`Baru · ${days} hari`} value={users.new_30_days} hint={`${number(users.new_7_days)} dalam 7 hari`} />
        <Stat label="Sudah onboarding" value={users.onboarded} hint={`${number(users.suspended)} disuspend`} />
      </Group>

      <Group title="Project open source">
        <Stat label="Sedang berjalan" value={projects.running} hint={`dari ${number(projects.total)} terdaftar`} />
        <Stat label={`Ada aktivitas · ${days} hari`} value={projects.with_activity_30_days} />
        <Stat label="Tidak aktif" value={projects.inactive} />
      </Group>

      <Group title="Keaktifan">
        <Stat label="PR digabung" value={activity.merged_pull_requests_30_days} hint={`${days} hari terakhir`} />
        <Stat label="PR dibuka" value={activity.opened_pull_requests_30_days} hint={`${number(activity.open_pull_requests)} masih terbuka`} />
        <Stat label="Issue terbuka" value={activity.open_issues} hint={`${number(activity.active_claims)} sedang diklaim`} />
        <Stat label="Kontributor" value={activity.contributors_30_days} hint={`PR digabung · ${days} hari`} />
        <Stat label="Thread baru" value={activity.new_threads_30_days} />
        <Stat label="Balasan baru" value={activity.new_replies_30_days} />
        <Stat label="Laporan terbuka" value={moderation.open_reports} />
        <Stat label="Usulan project" value={moderation.pending_proposals} hint="menunggu keputusan" />
      </Group>

      <div className="mt-6 rounded-2xl border border-line bg-white p-5">
        <h2 className="text-base font-bold text-ink">Aktivitas GitHub per hari</h2>
        <p className="mb-4 mt-1 text-xs text-slate-500">Semua project berjalan, 90 hari terakhir.</p>
        <ActivityBars heatmap={activity.heatmap} />
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-white">
        <div className="border-b border-line px-5 py-4">
          <h2 className="text-base font-bold text-ink">Project yang sedang berjalan</h2>
          <p className="mt-1 text-xs text-slate-500">Diurutkan dari yang paling aktif dalam {days} hari terakhir.</p>
        </div>
        {running.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">Belum ada project yang berjalan.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-paper font-mono text-[11px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-4 py-3">Aktivitas {days}h</th>
                  <th className="px-4 py-3">PR digabung</th>
                  <th className="px-4 py-3">PR / issue terbuka</th>
                  <th className="px-4 py-3">Pengikut</th>
                  <th className="px-4 py-3">Terakhir aktif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {running.map((project) => (
                  <tr key={project.slug}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-ink">{project.title}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">{project.full_name}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{number(project.activities_30_days)}</td>
                    <td className="px-4 py-3 text-slate-700">{number(project.merged_pull_requests_30_days)}</td>
                    <td className="px-4 py-3 text-slate-700">{number(project.open_pull_requests)} / {number(project.open_issues)}</td>
                    <td className="px-4 py-3 text-slate-700">{number(project.followers)}</td>
                    <td className="px-4 py-3 text-slate-700">{lastSeen(project.last_activity_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
