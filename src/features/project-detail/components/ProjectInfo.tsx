import { DISCORD_URL, GITHUB_ORG_URL } from '../../landing/data';
import { BookIcon, ChatIcon, ClockIcon } from '../../landing/components/Icons';
import type { ProjectDetail } from '../data';

/** Tentang project: deskripsi, maintainer, jadwal mentoring, dan tautan panduan. */
export default function ProjectInfo({ project }: { project: ProjectDetail }) {
  const repoUrl = `${GITHUB_ORG_URL}/${project.slug}`;

  return (
    <section aria-labelledby="about-title" className="grid gap-8 md:grid-cols-[1.3fr_1fr]">
      <div>
        <h2 id="about-title" className="text-xl font-bold text-ink">Tentang project</h2>
        <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-slate-600">
          {project.description.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>

        <h3 className="mt-8 text-sm font-bold text-ink">Maintainer</h3>
        <ul className="mt-3 space-y-2.5">
          {project.maintainers.map((m) => (
            <li key={m.login} className="flex items-center gap-3">
              <span className={`grid h-9 w-9 place-items-center rounded-full text-sm font-bold text-white ${m.color}`}>{m.name[0]}</span>
              <span>
                <span className="block text-sm font-semibold text-ink">{m.name}</span>
                <span className="block font-mono text-xs text-slate-500">@{m.login}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-3">
        <div className="rounded-2xl border border-line bg-white p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-ink"><ClockIcon size={16} className="text-brand-600" /> Jadwal</p>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Mentoring</dt><dd className="text-right font-semibold text-ink">{project.mentoringHours}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-500">Office hours</dt><dd className="text-right font-semibold text-ink">{project.officeHours}</dd></div>
          </dl>
        </div>
        <div className="rounded-2xl border border-line bg-white p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-ink"><BookIcon size={16} className="text-brand-600" /> Panduan &amp; kanal</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              {project.contributingPath ? (
                <a className="font-semibold text-brand-600 hover:text-brand-700" href={`${repoUrl}/blob/main/${project.contributingPath}`}>CONTRIBUTING.md</a>
              ) : (
                <span className="text-slate-500">Belum ada CONTRIBUTING.md. Tanya maintainer dulu.</span>
              )}
            </li>
            <li>
              <a className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:text-brand-700" href={DISCORD_URL}>
                <ChatIcon size={15} /> {project.chat.channel} di {project.chat.platform}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}
