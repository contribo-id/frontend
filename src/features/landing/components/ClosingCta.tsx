import type { CSSProperties } from 'react';
import { COMMUNITY_URL, GITHUB_ORG_URL } from '../data';
import { ChatIcon, GitHubIcon } from './Icons';
import Reveal from './Reveal';

/** Ajakan penutup. Ilustrasi branch yang tergambar lalu merge saat bagian ini muncul. */
export default function ClosingCta() {
  return (
    <section className="px-5 pb-20">
      <Reveal className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-ink px-6 py-14 sm:px-12 md:py-16">
        <svg className="pointer-events-none absolute -right-6 bottom-0 hidden h-full w-[420px] md:block" viewBox="0 0 420 260" fill="none" aria-hidden="true">
          <line x1="0" y1="200" x2="420" y2="200" stroke="#2c2f3a" strokeWidth="3" />
          <path className="draw-line" pathLength={1} d="M60 200 C90 200 90 110 130 110 H270 C310 110 310 200 340 200" stroke="var(--color-brand-500)" strokeWidth="3" strokeLinecap="round" style={{ '--delay': '0.3s' } as CSSProperties} />
          {[170, 220].map((x, i) => (
            <circle key={x} className="pop" cx={x} cy="110" r="7" fill="var(--color-ink)" stroke="var(--color-brand-500)" strokeWidth="3" style={{ '--delay': `${0.9 + i * 0.2}s` } as CSSProperties} />
          ))}
          <circle className="pop" cx="340" cy="200" r="10" fill="var(--color-brand-500)" style={{ '--delay': '1.6s' } as CSSProperties} />
          <path className="draw-line" pathLength={1} d="m334.5 200 4 4 7-8" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ '--delay': '1.85s' } as CSSProperties} />
        </svg>

        <div className="relative max-w-xl">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">Issue pertamamu sudah menunggu.</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-slate-300">
            Buka GitHub Org, pilih repo yang menarik, lalu cari label <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-sm text-white">good first issue</span>. Bingung mulai dari mana? Tanya di GitHub Discussions.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={GITHUB_ORG_URL} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 font-semibold text-ink transition hover:bg-brand-100">
              <GitHubIcon size={18} /> Buka GitHub Org
            </a>
            <a href={COMMUNITY_URL} className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 font-semibold text-white transition hover:bg-white/10">
              <ChatIcon size={18} /> GitHub Discussions
            </a>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
