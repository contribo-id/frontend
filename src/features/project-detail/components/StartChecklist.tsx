import { useState } from 'react';
import { CheckIcon } from '../../landing/components/Icons';

/**
 * Langkah memulai kontribusi dalam bentuk checklist pribadi.
 * Versi nyata menyimpan progres lewat GET/PUT /api/v1/projects/{slug}/checklist.
 */
export default function StartChecklist({ steps }: { steps: string[] }) {
  const [done, setDone] = useState<boolean[]>(() => steps.map(() => false));
  const count = done.filter(Boolean).length;
  const percent = Math.round((count / steps.length) * 100);

  const toggle = (i: number) => setDone((d) => d.map((v, k) => (k === i ? !v : v)));

  return (
    <section aria-labelledby="steps-title">
      <div className="flex items-end justify-between gap-3">
        <h2 id="steps-title" className="text-xl font-bold text-ink">Cara mulai</h2>
        <p className="font-mono text-xs text-slate-500">{count}/{steps.length} selesai</p>
      </div>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Progres checklist">
        <div className="h-full rounded-full bg-brand-500 transition-all duration-500 ease-out" style={{ width: `${percent}%` }} />
      </div>

      <ol className="mt-5 space-y-2">
        {steps.map((step, i) => (
          <li key={step}>
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${done[i] ? 'border-emerald-200 bg-emerald-50/50' : 'border-line bg-white hover:border-slate-300'}`}>
              <input type="checkbox" className="peer sr-only" checked={done[i]} onChange={() => toggle(i)} />
              <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 ${done[i] ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-300 bg-white'}`}>
                {done[i] && <CheckIcon size={13} strokeWidth={3} />}
              </span>
              <span className={`text-[15px] leading-relaxed ${done[i] ? 'text-slate-400 line-through' : 'text-slate-700'}`}>
                <span className="mr-1.5 font-mono text-xs text-slate-400">{i + 1}.</span>{step}
              </span>
            </label>
          </li>
        ))}
      </ol>
      {count === steps.length && (
        <p className="enter mt-4 rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">Siap! Sekarang klaim satu issue di atas dan mulai kerjakan.</p>
      )}
    </section>
  );
}
