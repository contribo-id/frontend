import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ensureCsrfCookie, extractApiError } from '../../lib/api';

interface ApiLearningModule {
  slug: string;
  title: string;
  summary: string;
  body?: string | null;
  video_url?: string | null;
  example_pr_url?: string | null;
  position?: number;
  is_published?: boolean;
}

interface Props {
  onNotice: (notice: { kind: 'ok' | 'err'; text: string }) => void;
}

const EMPTY_FORM = {
  slug: '',
  title: '',
  summary: '',
  body: '',
  video_url: '',
  example_pr_url: '',
  position: '10',
  is_published: false,
};

/**
 * Tab Modul Belajar di Panel Admin.
 * Daftar dibaca lewat `GET /api/v1/learning/modules`; pembuatan dan perubahan
 * memakai `POST/PATCH /api/v1/admin/learning/modules`.
 */
export default function AdminLearningTab({ onNotice }: Props) {
  const [modules, setModules] = useState<ApiLearningModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSummary, setEditSummary] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<{ data: ApiLearningModule[] }>('/api/v1/learning/modules');
      setModules(res.data.data ?? []);
    } catch (err) {
      setModules([]);
      setError(extractApiError(err, 'Modul belajar belum bisa dimuat.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await ensureCsrfCookie();
      await api.post('/api/v1/admin/learning/modules', {
        slug: form.slug.trim(),
        title: form.title.trim(),
        summary: form.summary.trim(),
        body: form.body,
        video_url: form.video_url.trim() || null,
        example_pr_url: form.example_pr_url.trim() || null,
        position: Number(form.position) || 0,
        is_published: form.is_published,
      });
      onNotice({ kind: 'ok', text: `Modul "${form.title.trim()}" dibuat.` });
      setForm(EMPTY_FORM);
      setShowForm(false);
      await load();
    } catch (err) {
      onNotice({ kind: 'err', text: extractApiError(err, 'Gagal membuat modul.') });
    } finally {
      setSaving(false);
    }
  };

  const patchModule = async (slug: string, payload: Record<string, unknown>, success: string) => {
    setSaving(true);
    try {
      await ensureCsrfCookie();
      await api.patch(`/api/v1/admin/learning/modules/${encodeURIComponent(slug)}`, payload);
      onNotice({ kind: 'ok', text: success });
      await load();
    } catch (err) {
      onNotice({ kind: 'err', text: extractApiError(err, 'Gagal mengubah modul.') });
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async (module: ApiLearningModule) => {
    const next = !module.is_published;
    await patchModule(
      module.slug,
      { is_published: next },
      next ? `Modul "${module.title}" diterbitkan.` : `Modul "${module.title}" disembunyikan.`,
    );
  };

  const beginEdit = (module: ApiLearningModule) => {
    setEditingSlug(module.slug);
    setEditTitle(module.title);
    setEditSummary(module.summary);
  };

  const saveEdit = async (slug: string) => {
    await patchModule(
      slug,
      { title: editTitle.trim(), summary: editSummary.trim() },
      'Judul dan ringkasan modul diperbarui.',
    );
    setEditingSlug(null);
  };

  return (
    <section className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-xs leading-relaxed text-slate-600">
          Modul yang diterbitkan tampil di halaman Belajar. Isi modul memakai Markdown; pisahkan paragraf dengan satu baris kosong.
        </p>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600"
        >
          {showForm ? 'Tutup form' : 'Buat modul baru'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={create} className="enter grid gap-4 rounded-2xl border border-line bg-white p-6 sm:grid-cols-2">
          <div>
            <label htmlFor="lm-slug" className="block text-xs font-semibold text-ink">Slug</label>
            <input
              id="lm-slug"
              value={form.slug}
              onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
              placeholder="dasar-git"
              pattern="[a-z0-9-]+"
              className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 font-mono text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
              required
            />
          </div>
          <div>
            <label htmlFor="lm-title" className="block text-xs font-semibold text-ink">Judul</label>
            <input
              id="lm-title"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              maxLength={120}
              className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="lm-summary" className="block text-xs font-semibold text-ink">Ringkasan</label>
            <input
              id="lm-summary"
              value={form.summary}
              onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
              maxLength={300}
              className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="lm-body" className="block text-xs font-semibold text-ink">Isi modul (Markdown)</label>
            <textarea
              id="lm-body"
              rows={6}
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
              maxLength={20000}
              className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 font-mono text-xs text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
              required
            />
          </div>
          <div>
            <label htmlFor="lm-video" className="block text-xs font-semibold text-ink">URL video (opsional)</label>
            <input
              id="lm-video"
              type="url"
              value={form.video_url}
              onChange={(e) => setForm((f) => ({ ...f, video_url: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="lm-pr" className="block text-xs font-semibold text-ink">URL contoh PR (opsional)</label>
            <input
              id="lm-pr"
              type="url"
              value={form.example_pr_url}
              onChange={(e) => setForm((f) => ({ ...f, example_pr_url: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="lm-position" className="block text-xs font-semibold text-ink">Urutan</label>
            <input
              id="lm-position"
              type="number"
              value={form.position}
              onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </div>
          <label className="flex items-end gap-2 pb-2 text-xs font-semibold text-ink">
            <input
              type="checkbox"
              checked={form.is_published}
              onChange={(e) => setForm((f) => ({ ...f, is_published: e.target.checked }))}
              className="h-4 w-4 accent-brand-600"
            />
            Terbitkan sekarang
          </label>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={() => setShowForm(false)} className="rounded-lg px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-ink">
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan modul'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">Memuat modul...</p>
        ) : modules.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Belum ada modul belajar. Buat modul pertama di atas.</p>
        ) : (
          modules.map((module) => (
            <article key={module.slug} className="p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-slate-500">
                    <span>#{module.position ?? 0}</span>
                    <span className={module.is_published ? 'font-semibold text-emerald-700' : 'font-semibold text-amber-700'}>
                      {module.is_published ? 'Terbit' : 'Draf'}
                    </span>
                    <span>· {module.slug}</span>
                  </p>
                  {editingSlug === module.slug ? (
                    <div className="mt-2 space-y-2">
                      <input
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        aria-label="Judul modul"
                        className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm font-semibold text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                      />
                      <input
                        value={editSummary}
                        onChange={(e) => setEditSummary(e.target.value)}
                        aria-label="Ringkasan modul"
                        className="w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => saveEdit(module.slug)}
                          disabled={saving}
                          className="rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          Simpan
                        </button>
                        <button type="button" onClick={() => setEditingSlug(null)} className="text-xs font-semibold text-slate-600 hover:text-ink">
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h2 className="mt-1 text-sm font-bold text-ink">{module.title}</h2>
                      <p className="mt-0.5 text-xs text-slate-600">{module.summary}</p>
                    </>
                  )}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
                  {editingSlug !== module.slug && (
                    <button
                      type="button"
                      onClick={() => beginEdit(module)}
                      className="rounded-lg border border-line bg-white px-3 py-1.5 font-semibold text-slate-700 hover:border-slate-400"
                    >
                      Ubah
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => togglePublished(module)}
                    disabled={saving}
                    className={`rounded-lg border px-3 py-1.5 font-semibold transition disabled:opacity-50 ${
                      module.is_published
                        ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    {module.is_published ? 'Sembunyikan' : 'Terbitkan'}
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
