import { useEffect, useState, type CSSProperties } from 'react';
import { GITHUB_ORG_URL, WORKFLOW_STEPS } from '../data';
import { useInView, usePrefersReducedMotion } from '../hooks';
import { ArrowRightIcon, CheckIcon, IssueIcon, PullRequestIcon } from './Icons';
import GitGraph from './illustrations/GitGraph';
import Reveal from './Reveal';

/** Lama tiap langkah saat diputar otomatis (ms). */
const AUTOPLAY_MS = 4200;

/** Mock UI yang menyertai tiap langkah: issue, terminal, PR, review, merged. */
function StepPreview({ stage }: { stage: number }) {
  switch (stage) {
    case 0:
      return (
        <div className="rounded-xl border border-line p-4">
          <div className="flex items-start gap-2.5">
            <IssueIcon size={18} className="mt-0.5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-semibold text-ink">Tambah dark mode di halaman menu <span className="font-normal text-slate-400">#38</span></p>
              <p className="mt-1 font-mono text-xs text-slate-500">
                <span className="font-semibold text-emerald-700">good first issue</span> · area:web
              </p>
              <p className="mt-3 text-sm text-slate-600">Diklaim oleh <b className="text-ink">@kamu</b> · berlaku sampai 7 hari</p>
            </div>
          </div>
        </div>
      );
    case 1:
      return (
        <pre className="overflow-x-auto rounded-xl bg-ink p-4 font-mono text-[13px] leading-relaxed text-slate-200">
          <code>
            <span className="text-slate-500">$</span> gh repo fork contribo-id/nama-proyek --clone{'\n'}
            <span className="text-slate-500">$</span> git switch -c fix/dark-mode{'\n'}
            <span className="text-emerald-400">Switched to a new branch 'fix/dark-mode'</span>
            <span className="blink ml-0.5 inline-block h-4 w-2 translate-y-0.5 bg-slate-300" />
          </code>
        </pre>
      );
    case 2:
      return (
        <div className="rounded-xl border border-line p-4">
          <div className="flex items-start gap-2.5">
            <PullRequestIcon size={18} className="mt-0.5 shrink-0 text-emerald-600" />
            <div className="min-w-0">
              <p className="font-semibold text-ink">Tambah dark mode di halaman menu <span className="font-normal text-slate-400">#42</span></p>
              <p className="mt-1 text-sm text-slate-600"><b className="text-ink">kamu</b> ingin merge 2 commit dari <code className="rounded bg-brand-50 px-1 text-brand-700">fix/dark-mode</code></p>
              <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-600">Closes #38</p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700"><CheckIcon size={15} strokeWidth={2.5} /> Semua pengecekan lolos</p>
            </div>
          </div>
        </div>
      );
    case 3:
      return (
        <div className="overflow-hidden rounded-xl border border-line">
          <div className="bg-slate-50 px-4 py-2 font-mono text-xs text-slate-500">src/styles/menu.css</div>
          <div className="font-mono text-[13px]">
            <p className="bg-red-50 px-4 py-1 text-red-700">-  color: #000;</p>
            <p className="bg-emerald-50 px-4 py-1 text-emerald-700">+  color: var(--fg);</p>
          </div>
          <div className="space-y-3 border-t border-line p-4 text-sm">
            <p><b className="text-ink">maintainer</b> <span className="ml-1 font-mono text-xs text-brand-700">· Maintainer</span><br /><span className="text-slate-600">Sudah benar. Background-nya juga pakai variabel ya, biar konsisten.</span></p>
            <p><b className="text-ink">kamu</b><br /><span className="text-slate-600">Siap, sudah aku push di commit terakhir.</span></p>
          </div>
        </div>
      );
    default:
      return (
        <div className="rounded-xl border border-line p-4">
          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            <span className="inline-flex items-center gap-1.5 text-brand-700"><PullRequestIcon size={15} /> Merged</span>
            <span className="text-slate-300">·</span>
            <span className="font-mono text-xs text-emerald-700">contribo:valid</span>
          </p>
          <p className="mt-3 text-sm text-slate-600">Masuk ke profil portofolio publik:</p>
          <p className="mt-1 font-mono text-sm font-semibold text-ink">contribo.id/u/kamu</p>
        </div>
      );
  }
}

/**
 * Blok "Cara kerja": daftar langkah di kiri, grafik git + mock UI di kanan.
 * Diputar otomatis saat terlihat, dan berhenti begitu pengguna memilih langkah sendiri.
 */
export default function WorkflowShowcase() {
  const [stage, setStage] = useState(0);
  const [userPicked, setUserPicked] = useState(false);
  const reduced = usePrefersReducedMotion();
  const { ref, inView } = useInView<HTMLDivElement>(0.35);
  const autoplay = inView && !userPicked && !reduced;

  useEffect(() => {
    if (!autoplay) return;
    const id = window.setTimeout(() => setStage((s) => (s + 1) % WORKFLOW_STEPS.length), AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [autoplay, stage]);

  const pick = (i: number) => {
    setUserPicked(true);
    setStage(i);
  };

  return (
    <div className="grid items-start gap-10 md:grid-cols-[0.9fr_1.1fr] md:gap-14">
      <Reveal>
        <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-brand-600">GitHub &amp; GitHub Org</p>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Alurnya sama dengan tim engineering sungguhan.</h2>
        <p className="mt-4 text-[17px] leading-relaxed text-slate-600">
          Semua repo ada di satu GitHub Org, jadi setiap issue, commit, dan review bisa dilihat terbuka. Kamu tidak perlu izin khusus untuk mulai.
        </p>

        <ol className="mt-8 space-y-1.5" aria-label="Langkah kontribusi">
          {WORKFLOW_STEPS.map((s, i) => {
            const on = i === stage;
            return (
              <li key={s.title}>
                <button
                  onClick={() => pick(i)}
                  aria-current={on ? 'step' : undefined}
                  className={`relative w-full overflow-hidden rounded-xl border px-4 py-3 text-left transition ${on ? 'border-line bg-white' : 'border-transparent hover:bg-white/70'}`}
                >
                  <span className="flex items-center gap-3">
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full font-mono text-xs font-bold transition ${i < stage ? 'bg-brand-600 text-white' : on ? 'bg-ink text-white' : 'bg-slate-200 text-slate-600'}`}>
                      {i < stage ? <CheckIcon size={14} strokeWidth={2.5} /> : i + 1}
                    </span>
                    <span className={`font-semibold ${on ? 'text-ink' : 'text-slate-600'}`}>{s.title}</span>
                  </span>
                  {on && <span key={stage} className="enter mt-2 block pl-10 text-sm leading-relaxed text-slate-600">{s.description}</span>}
                  {on && autoplay && (
                    <span
                      key={`p-${stage}`}
                      className="step-progress absolute bottom-0 left-0 h-0.5 w-full bg-brand-500"
                      style={{ '--duration': `${AUTOPLAY_MS}ms` } as CSSProperties}
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ol>

        <a href={GITHUB_ORG_URL} className="group mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700">
          Lihat GitHub Org Contribo <ArrowRightIcon size={16} className="transition-transform group-hover:translate-x-0.5" />
        </a>
      </Reveal>

      <Reveal delay={0.1}>
        <div ref={ref} className="rounded-2xl border border-line bg-white">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <p className="font-mono text-xs text-slate-500">contribo-id / nama-proyek</p>
            <p className="font-mono text-xs font-semibold text-brand-600">langkah {stage + 1}/{WORKFLOW_STEPS.length}</p>
          </div>
          <div className="px-5 pt-4">
            <GitGraph stage={stage} />
          </div>
          <div key={stage} className="enter min-h-[188px] px-5 pb-5 pt-2">
            <StepPreview stage={stage} />
          </div>
        </div>
      </Reveal>
    </div>
  );
}
