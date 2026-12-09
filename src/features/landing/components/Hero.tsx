import type { CSSProperties } from 'react';
import { Link } from '../../../lib/router';
import { DISCORD_URL } from '../data';
import { ArrowRightIcon, ChatIcon, CheckIcon } from './Icons';
import ContributionLoop from './illustrations/ContributionLoop';
import Reveal from './Reveal';

const HIGHLIGHTS = [
  'Web, machine learning, tools, dan project kampus lainnya',
  'Alur kerja GitHub yang sama dengan tim engineering',
  'Forum per project, plus Discord untuk ngobrol cepat',
];

/** Hero dua kolom: proposisi nilai di kiri, ilustrasi siklus kontribusi di kanan. */
export default function Hero() {
  return (
    <section id="top" className="border-b border-line">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 md:grid-cols-[1.05fr_1fr] md:pb-24 md:pt-20">
        <Reveal>
          <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-brand-600">Untuk mahasiswa Indonesia</p>
          <h1 className="mt-4 text-[2.6rem] font-extrabold leading-[1.08] tracking-tight text-ink sm:text-[3.4rem]">
            Kerjakan project open source sungguhan,{' '}
            <span className="relative inline-block whitespace-nowrap">
              sebelum lulus.
              {/* Garis bawah coretan tangan yang tergambar saat muncul */}
              <svg className="absolute -bottom-2 left-0 h-3 w-full" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
                <path className="draw-line" pathLength={1} d="M2 8 C40 3 90 2 130 5 S180 9 198 4" fill="none" stroke="var(--color-brand-500)" strokeWidth="3.5" strokeLinecap="round" style={{ '--delay': '0.5s' } as CSSProperties} />
              </svg>
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-slate-600">
            Contribo adalah komunitas gratis untuk mahasiswa Indonesia yang ingin pengalaman kerja nyata sebelum lulus. Pilih issue dari repo open source di GitHub Org Contribo, kerjakan lewat pull request, dan dapat review dari maintainer. PR yang diterima tercatat di profil portofolio yang bisa dicek siapa saja, termasuk rekruter.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/projects" className="group inline-flex items-center gap-2 rounded-xl bg-ink px-5 py-3 font-semibold text-white transition hover:bg-brand-600">
              Lihat Proyek Terbuka
              <ArrowRightIcon size={18} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <a href={DISCORD_URL} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-5 py-3 font-semibold text-ink transition hover:border-slate-400">
              <ChatIcon size={18} /> Gabung Discord
            </a>
          </div>
          <ul className="mt-10 space-y-2.5">
            {HIGHLIGHTS.map((h) => (
              <li key={h} className="flex items-start gap-2.5 text-[15px] text-slate-700">
                <CheckIcon size={16} strokeWidth={2.2} className="mt-1 shrink-0 text-brand-600" />
                {h}
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.15}>
          <ContributionLoop />
        </Reveal>
      </div>
    </section>
  );
}
