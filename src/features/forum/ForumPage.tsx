import { useMemo, useState } from 'react';
import type { ProjectRecord } from '../projects/types';
import { PROJECT_CATEGORIES } from '../projects/types';
import { ArrowRightIcon, ForumIcon } from '../landing/components/Icons';
import { Link } from '../../lib/router';

interface Props {
  projects: ProjectRecord[];
  loading?: boolean;
}

/**
 * Halaman Forum (`/forum`).
 * API belum menyediakan daftar thread lintas project, jadi halaman ini menjadi
 * pintu masuk ke forum tiap project. Thread asli tetap dibaca dari endpoint project.
 */
export default function ForumPage({ projects, loading = false }: Props) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.tech_stack.some((t) => t.toLowerCase().includes(q)),
    );
  }, [projects, query]);

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:py-14">
      <div className="border-b border-line pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-600">Forum komunitas</p>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          Diskusi yang tetap punya konteks.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          Setiap project punya ruang diskusi sendiri. Pilih project untuk membaca thread, bertanya, atau berbagi progres.
          Pertanyaan yang tersimpan di forum bisa dibaca kontributor berikutnya.
        </p>
        <label className="mt-5 block max-w-md">
          <span className="sr-only">Cari project</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari project atau teknologi..."
            className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400 focus:border-brand-500 focus:outline-none"
          />
        </label>
      </div>

      {loading ? (
        <div className="mt-8 space-y-3" aria-label="Memuat forum">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
          <p className="text-sm font-semibold text-ink">
            {projects.length === 0 ? 'Belum ada project untuk didiskusikan.' : 'Tidak ada project yang cocok.'}
          </p>
          <p className="mt-1.5 text-sm text-slate-600">
            {projects.length === 0 ? 'Forum akan terbuka setelah project pertama terdaftar.' : 'Coba kata kunci lain.'}
          </p>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
          {filtered.map((p) => (
            <li key={p.slug}>
              <Link
                to={`/projects/${p.slug}?tab=diskusi`}
                className="group flex items-start gap-4 px-5 py-4 transition hover:bg-paper"
              >
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-paper text-brand-600">
                  <ForumIcon size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 text-sm font-bold text-ink group-hover:text-brand-700">
                    {p.name}
                    <span className="font-mono text-[11px] font-medium text-slate-400">
                      {PROJECT_CATEGORIES.find((c) => c.id === p.category)?.label}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-slate-600">{p.summary}</span>
                  <span className="mt-1 block font-mono text-[11px] text-slate-500">
                    {p.maintainers.length > 0
                      ? `Maintainer: ${p.maintainers.map((m) => `@${m.login}`).join(', ')}`
                      : 'Buka forum untuk melihat thread'}
                  </span>
                </span>
                <ArrowRightIcon size={16} className="mt-1 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
