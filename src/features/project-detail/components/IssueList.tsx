import { useState } from 'react';
import { GITHUB_ORG_URL } from '../../landing/data';
import { CheckIcon, IssueIcon } from '../../landing/components/Icons';
import type { ProjectIssue } from '../data';

/** Batas klaim aktif per orang (docs/05: maks. 2 aktif, masing-masing 7 hari). */
const MAX_ACTIVE_CLAIMS = 2;

interface Props {
  slug: string;
  issues: ProjectIssue[];
}

/**
 * Daftar issue terbuka dengan filter "good first issue" dan tombol klaim.
 * Klaim di sini hanya state lokal (contoh); versi nyata memanggil
 * POST /api/v1/issues/{id}/claim dan butuh login + onboarding.
 */
export default function IssueList({ slug, issues }: Props) {
  const [onlyBeginner, setOnlyBeginner] = useState(false);
  const [myClaims, setMyClaims] = useState<number[]>([]);

  const visible = onlyBeginner ? issues.filter((i) => i.goodFirstIssue) : issues;
  const limitReached = myClaims.length >= MAX_ACTIVE_CLAIMS;

  const toggleClaim = (n: number) =>
    setMyClaims((list) => (list.includes(n) ? list.filter((x) => x !== n) : [...list, n]));

  return (
    <section aria-labelledby="issues-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="issues-title" className="text-xl font-bold text-ink">Issue terbuka</h2>
          <p className="mt-1 text-sm text-slate-500">Klaim dulu sebelum mengerjakan. Maks. {MAX_ACTIVE_CLAIMS} klaim aktif, berlaku 7 hari.</p>
        </div>
        <label className="inline-flex cursor-pointer select-none items-center gap-2 text-sm font-semibold text-slate-700">
          <span className="relative inline-flex">
            <input type="checkbox" className="peer sr-only" checked={onlyBeginner} onChange={(e) => setOnlyBeginner(e.target.checked)} />
            <span className="h-5 w-9 rounded-full bg-slate-200 transition-colors peer-checked:bg-brand-600 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2" />
            <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
          </span>
          Hanya good first issue
        </label>
      </div>

      <ul className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">
        {visible.map((issue, i) => {
          const mine = myClaims.includes(issue.number);
          const takenByOther = issue.claimedBy !== null;
          return (
            <li key={issue.number} className="enter flex flex-col gap-3 p-4 transition-colors hover:bg-paper sm:flex-row sm:items-center" style={{ animationDelay: `${i * 0.04}s` }}>
              <IssueIcon size={18} className={`hidden shrink-0 sm:block ${takenByOther || mine ? 'text-slate-400' : 'text-emerald-600'}`} />
              <div className="min-w-0 flex-1">
                <a href={`${GITHUB_ORG_URL}/${slug}/issues/${issue.number}`} className="font-semibold text-ink hover:text-brand-600">
                  {issue.title} <span className="font-normal text-slate-400">#{issue.number}</span>
                </a>
                <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-semibold">
                  {issue.goodFirstIssue && <span className="rounded-full bg-violet-100 px-2 py-0.5 text-violet-800">good first issue</span>}
                  {issue.labels.map((l) => (
                    <span key={l} className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{l}</span>
                  ))}
                </div>
              </div>

              <div className="shrink-0">
                {takenByOther ? (
                  <span className="text-sm text-slate-500">Diklaim <b className="text-slate-700">@{issue.claimedBy}</b></span>
                ) : mine ? (
                  <span className="inline-flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-sm font-semibold text-emerald-700">
                      <CheckIcon size={14} strokeWidth={2.5} /> Diklaim olehmu · 7 hari
                    </span>
                    <button onClick={() => toggleClaim(issue.number)} className="text-xs font-semibold text-slate-500 hover:text-ink">Lepas</button>
                  </span>
                ) : (
                  <button
                    onClick={() => toggleClaim(issue.number)}
                    disabled={limitReached}
                    title={limitReached ? `Maks. ${MAX_ACTIVE_CLAIMS} klaim aktif` : undefined}
                    className="rounded-lg border border-line px-3.5 py-1.5 text-sm font-semibold text-ink transition hover:border-brand-500 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {limitReached ? 'Maks. 2 klaim' : 'Klaim'}
                  </button>
                )}
              </div>
            </li>
          );
        })}
        {visible.length === 0 && <li className="p-8 text-center text-sm text-slate-500">Belum ada good first issue di project ini.</li>}
      </ul>
    </section>
  );
}
