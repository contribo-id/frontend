import { useMemo, useState, type CSSProperties } from 'react';
import { CATEGORIES, CATEGORY_STYLE, GITHUB_ORG_URL, PROJECTS, type CategoryFilter } from '../data';
import { ArrowRightIcon, GitHubIcon } from './Icons';
import Reveal from './Reveal';
import { Link } from '../../../lib/router';

interface Props {
  /** Dipanggil saat tautan "Diskusi" pada kartu diklik, dengan slug project-nya. */
  onOpenDiscussion: (projectSlug: string) => void;
}

/** Direktori project dengan filter kategori. Kartu muncul bertahap setiap filter berganti. */
export default function ProjectDirectory({ onOpenDiscussion }: Props) {
  const [category, setCategory] = useState<CategoryFilter>('all');

  const visible = useMemo(
    () => (category === 'all' ? PROJECTS : PROJECTS.filter((p) => p.category === category)),
    [category],
  );
  const countFor = (id: CategoryFilter) => (id === 'all' ? PROJECTS.length : PROJECTS.filter((p) => p.category === id).length);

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
          <p className="font-mono text-xs text-slate-500">Contoh tampilan · data asli diambil dari GitHub</p>
        </Reveal>

        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Filter kategori project">
          {CATEGORIES.map((c) => {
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

        {/* key={category}: seluruh grid dipasang ulang supaya animasi masuk diputar lagi */}
        <div key={category} className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((p, i) => {
            const categoryLabel = CATEGORIES.find((c) => c.id === p.category)?.label;
            return (
              <article
                key={p.slug}
                className="enter group flex flex-col rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:border-slate-400"
                style={{ '--delay': `${i * 0.05}s` } as CSSProperties}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className={`rounded-md px-2 py-1 ring-1 ring-inset ${CATEGORY_STYLE[p.category]}`}>{categoryLabel}</span>
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <span className={`h-1.5 w-1.5 rounded-full ${p.status === 'Butuh kontributor' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                    {p.status}
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-bold text-ink">
                  <Link to={`/projects/${p.slug}`} className="hover:text-brand-600">{p.name}</Link>
                </h3>
                <p className="mt-0.5 font-mono text-xs text-slate-500">contribo-id/{p.slug}</p>
                <p className="mt-3 flex-1 text-[15px] leading-relaxed text-slate-600">{p.summary}</p>

                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  {p.stack.map((s) => (
                    <span key={s} className="rounded-md border border-line px-2 py-0.5 font-mono text-xs text-slate-600">{s}</span>
                  ))}
                  <span className={`ml-auto text-xs font-bold ${p.difficulty === 'Pemula' ? 'text-emerald-700' : 'text-amber-700'}`}>{p.difficulty}</span>
                </div>

                <div className="mt-5 flex items-center gap-4 border-t border-line pt-4 text-sm font-semibold">
                  <a className="inline-flex items-center gap-1.5 text-ink hover:text-brand-600" href={`${GITHUB_ORG_URL}/${p.slug}`}>
                    <GitHubIcon size={15} /> Repo
                  </a>
                  <a className="text-slate-600 hover:text-brand-600" href={GITHUB_ORG_URL}>Org</a>
                  <a className="text-slate-600 hover:text-brand-600" href="#discussions" onClick={() => onOpenDiscussion(p.slug)}>
                    Diskusi
                  </a>
                  <Link to={`/projects/${p.slug}`} className="ml-auto inline-flex items-center gap-1 text-brand-600 hover:text-brand-700">
                    Detail <ArrowRightIcon size={15} className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
