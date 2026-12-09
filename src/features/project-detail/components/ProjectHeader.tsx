import { Link } from '../../../lib/router';
import { CATEGORIES, CATEGORY_STYLE, GITHUB_ORG_URL } from '../../landing/data';
import { ArrowLeftIcon, ClockIcon, GitHubIcon } from '../../landing/components/Icons';
import type { ProjectDetail } from '../data';

/** Kepala halaman detail: breadcrumb, nama, ringkasan, tautan GitHub, dan fakta singkat. */
export default function ProjectHeader({ project }: { project: ProjectDetail }) {
  const categoryLabel = CATEGORIES.find((c) => c.id === project.category)?.label;
  const repoUrl = `${GITHUB_ORG_URL}/${project.slug}`;

  return (
    <header className="enter">
      <Link to="/#projects" className="group inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition-colors hover:text-ink">
        <ArrowLeftIcon size={16} className="transition-transform group-hover:-translate-x-0.5" />
        Semua project
      </Link>

      <div className="mt-6 flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span className={`rounded-md px-2 py-1 ring-1 ring-inset ${CATEGORY_STYLE[project.category]}`}>{categoryLabel}</span>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-1 text-slate-600">
          <span className={`h-1.5 w-1.5 rounded-full ${project.status === 'Butuh kontributor' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
          {project.status}
        </span>
      </div>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{project.name}</h1>
      <p className="mt-1 font-mono text-sm text-slate-500">contribo-id/{project.slug}</p>
      <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-slate-600">{project.summary}</p>

      <div className="mt-6 flex flex-wrap gap-2">
        <a href={repoUrl} className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600">
          <GitHubIcon size={16} /> Buka repo
        </a>
        <a href={GITHUB_ORG_URL} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-slate-400">
          GitHub Org
        </a>
      </div>

      {/* Fakta singkat */}
      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4">
        <div className="bg-white p-4">
          <dt className="text-xs font-semibold text-slate-500">Tingkat</dt>
          <dd className={`mt-1 font-bold ${project.difficulty === 'Pemula' ? 'text-emerald-700' : 'text-amber-700'}`}>{project.difficulty}</dd>
        </div>
        <div className="bg-white p-4">
          <dt className="text-xs font-semibold text-slate-500">Perkiraan waktu</dt>
          <dd className="mt-1 inline-flex items-center gap-1.5 font-bold text-ink"><ClockIcon size={15} className="text-slate-400" />±{project.estimatedHours} jam</dd>
        </div>
        <div className="col-span-2 bg-white p-4">
          <dt className="text-xs font-semibold text-slate-500">Stack</dt>
          <dd className="mt-1.5 flex flex-wrap gap-1.5">
            {project.stack.map((s) => (
              <span key={s} className="rounded-md border border-line px-2 py-0.5 font-mono text-xs text-slate-600">{s}</span>
            ))}
          </dd>
        </div>
      </dl>
    </header>
  );
}
