import { useState, type FormEvent } from 'react';
import { api, ensureCsrfCookie, extractApiError } from '../../lib/api';
import {
  DIFFICULTY_LABEL,
  PROJECT_CATEGORIES,
  type DifficultyLevel,
  type ProjectCategory,
} from '../projects/types';

const INPUT =
  'mt-1 w-full rounded-lg border border-line bg-paper px-3 py-2 text-sm text-ink focus:border-brand-500 focus:bg-white focus:outline-none';

/**
 * Form pendaftaran project oleh user (`POST /api/v1/projects`).
 * Repo harus ada di org GitHub resmi. Project mulai nonaktif sampai admin mengaktifkannya,
 * dan pembuat otomatis menjadi maintainer.
 */
export function CreateProjectCard() {
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState('contribo-id/');
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('web');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');
  const [effortHours, setEffortHours] = useState('3');
  const [techStack, setTechStack] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const categories = PROJECT_CATEGORIES.filter((c): c is { id: ProjectCategory; label: string } => c.id !== 'all');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await ensureCsrfCookie();
      await api.post('/api/v1/projects', {
        full_name: fullName.trim(),
        title: title.trim(),
        summary: summary.trim(),
        category,
        difficulty,
        estimated_effort_hours: effortHours ? Number(effortHours) : null,
        tech_stack: techStack.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setFullName('contribo-id/');
      setTitle('');
      setSummary('');
      setTechStack('');
      setOpen(false);
      setNotice({
        kind: 'ok',
        text: 'Project terdaftar dan Anda menjadi maintainer-nya. Project tampil di katalog setelah admin mengaktifkannya.',
      });
    } catch (err) {
      setNotice({ kind: 'err', text: extractApiError(err, 'Gagal mendaftarkan project.') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="create-project-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="create-project-heading" className="text-lg font-extrabold text-ink">
          Buat project
        </h2>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg bg-ink px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          {open ? 'Tutup form' : 'Tambah project'}
        </button>
      </div>
      <p className="mt-1 text-sm text-slate-600">
        Daftarkan repo di org <span className="font-mono text-ink">contribo-id/</span>. Anda otomatis menjadi maintainer; project
        tampil di katalog setelah admin mengaktifkannya.
      </p>

      {notice && (
        <div
          role="status"
          className={`mt-3 rounded-xl border px-4 py-3 text-xs font-semibold ${
            notice.kind === 'ok' ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-rose-300 bg-rose-50 text-rose-900'
          }`}
        >
          {notice.text}
        </div>
      )}

      {open && (
        <form onSubmit={submit} className="enter mt-4 grid gap-4 rounded-2xl border border-line bg-white p-6 sm:grid-cols-2">
          <div>
            <label htmlFor="cp-fullname" className="block text-xs font-semibold text-ink">Repo GitHub (full_name)</label>
            <input id="cp-fullname" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="contribo-id/nama-repo" className={`${INPUT} font-mono`} required />
          </div>
          <div>
            <label htmlFor="cp-title" className="block text-xs font-semibold text-ink">Nama project</label>
            <input id="cp-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={INPUT} required />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="cp-summary" className="block text-xs font-semibold text-ink">Ringkasan singkat</label>
            <input id="cp-summary" type="text" value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={300} className={INPUT} required />
          </div>
          <div>
            <label htmlFor="cp-cat" className="block text-xs font-semibold text-ink">Bidang</label>
            <select id="cp-cat" value={category} onChange={(e) => setCategory(e.target.value as ProjectCategory)} className={INPUT}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cp-diff" className="block text-xs font-semibold text-ink">Tingkat kesulitan</label>
            <select id="cp-diff" value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)} className={INPUT}>
              {(Object.keys(DIFFICULTY_LABEL) as DifficultyLevel[]).map((d) => (
                <option key={d} value={d}>{DIFFICULTY_LABEL[d]}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="cp-effort" className="block text-xs font-semibold text-ink">Estimasi jam kerja</label>
            <input id="cp-effort" type="number" min={1} max={1000} value={effortHours} onChange={(e) => setEffortHours(e.target.value)} className={INPUT} />
          </div>
          <div>
            <label htmlFor="cp-stack" className="block text-xs font-semibold text-ink">Tech stack (pisahkan koma)</label>
            <input id="cp-stack" type="text" value={techStack} onChange={(e) => setTechStack(e.target.value)} placeholder="React, Laravel" className={INPUT} />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={saving} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:opacity-60">
              {saving ? 'Menyimpan...' : 'Daftarkan project'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
