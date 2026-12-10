import { useMemo, useState, type CSSProperties } from 'react';
import { Link } from '../../../lib/router';
import {
  CATEGORY_BADGE_STYLE,
  DIFFICULTY_LABEL,
  PROJECT_CATEGORIES,
  type ProjectCategory,
  type ProjectRecord,
} from '../../projects/types';
import { ArrowRightIcon, GitHubIcon } from './Icons';
import Reveal from './Reveal';

type CategoryFilter = 'all' | ProjectCategory;

interface Props {
  projects: ProjectRecord[];
  loading?: boolean;
}

/** Direktori project dengan filter kategori; datanya berasal dari API. */
export default function ProjectDirectory({ projects, loading = false }: Props) {
  const [category, setCategory] = useState<CategoryFilter>('all');

  const visible = useMemo(
    () => (category === 'all' ? projects : projects.filter((p) => p.category === category)),
    [category, projects],
  );
  const countFor = (id: CategoryFilter) =>
    id === 'all' ? projects.length : projects.filter((p) => p.category === id).length;

  return (
    <section id="projects" className="scroll-mt-16 bg-paper">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <Reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Pilih project, lalu pilih issue-nya.</h2>
            <p className="mt-3 text-[17px] leading-relaxed text-slate-600">
              Setiap project punya repo di GitHub Org Contribo, issue yang ditandai tingkat kesulitannya, dan thread diskusi sendiri.
            </p>
          </div>
          <div className="flex flex-col items-start gap-2 md:items-end">
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:border-slate-400"
            >
              Buka katalog lengkap <ArrowRightIcon size={15} />
            </Link>
            <p className="font-mono text-xs text-slate-500">Data langsung dari contribo.id</p>
          </div>
        </Reveal>

        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter kategori project">
          {PROJECT_CATEGORIES.map((c) => {
            const on = c.id === category;
            return (
              <button
                key={c.id}
                aria-pressed={on}
                onClick={() => setCategory(c.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${on ? 'border-ink bg-ink text-white' : 'border-line bg-white text-slate-700 hover:border-slate-400'}`}
              >
                {c.label}
                <span className={`rounded-full px-1.5 text-xs ${on ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500'}`}>{countFor(c.id)}</span>
              </button>
            );
          })}
        </div>

        <p className="sr-only" aria-live="polite">{visible.length} project ditampilkan</p>

        {loading ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Memuat project">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-56 animate-pulse rounded-2xl border border-line bg-white" />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
            <p className="text-sm font-semibold text-ink">
              {projects.length === 0 ? 'Belum ada project yang terdaftar.' : 'Belum ada project di kategori ini.'}
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
              {projects.length === 0
                ? 'Project yang aktif di organisasi Contribo akan muncul di sini begitu ditambahkan oleh admin.'
                : 'Coba pilih kategori lain untuk melihat project yang tersedia.'}
            </p>
            <Link
              to="/forum"
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-4 py-2 text-sm font-semibold text-ink transition hover:border-slate-400"
            >
              Lihat forum komunitas <ArrowRightIcon size={15} />
            </Link>
          </div>
        ) : (
          /* key={category}: seluruh grid dipasang ulang supaya animasi masuk diputar lagi */
          <div key={category} className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((p, i) => (
              <article
                key={p.slug}
                className="enter group flex flex-col rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:border-slate-400"
                style={{ '--delay': `${i * 0.05}s` } as CSSProperties}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-ink">
                    <span className={`mr-1.5 rounded-full px-2 py-0.5 ring-1 ${CATEGORY_BADGE_STYLE[p.category] ?? 'bg-slate-50 text-slate-700 ring-slate-200'}`}>
                      {PROJECT_CATEGORIES.find((c) => c.id === p.category)?.label ?? p.category}
                    </span>
                    · {DIFFICULTY_LABEL[p.difficulty] ?? p.difficulty}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${p.status === 'Butuh kontributor' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    {p.status}
                  </span>
                </div>

                <Link to={`/projects/${p.slug}`} className="mt-3.5 block">
                  <h3 className="text-lg font-bold text-ink transition-colors group-hover:text-brand-600">{p.name}</h3>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">{p.full_name}</p>
                </Link>
                <p className="mt-2.5 flex-1 text-[15px] leading-relaxed text-slate-600">{p.summary}</p>

                <p className="mt-4 font-mono text-[11px] text-slate-500">{p.tech_stack.join(' · ')}</p>

                <div className="mt-4 flex items-center gap-4 border-t border-line pt-4 text-sm font-semibold">
                  {p.github_url && (
                    <a className="inline-flex items-center gap-1.5 text-slate-600 hover:text-ink" href={p.github_url} target="_blank" rel="noreferrer">
                      <GitHubIcon size={15} /> Repo
                    </a>
                  )}
                  <Link className="text-slate-600 hover:text-ink" to={`/projects/${p.slug}?tab=diskusi`}>
                    Diskusi
                  </Link>
                  <Link
                    to={`/projects/${p.slug}`}
                    className="ml-auto inline-flex items-center gap-1 text-brand-600 hover:text-brand-700"
                  >
                    Lihat issue <ArrowRightIcon size={15} className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
