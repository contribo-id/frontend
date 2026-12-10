import { Link } from '../../../lib/router';
import { COMMUNITY_URL } from '../data';
import { ArrowRightIcon, ChatIcon, ForumIcon } from './Icons';
import Reveal from './Reveal';

const POINTS = [
  { icon: ForumIcon, title: 'Forum per project', text: 'Pertanyaan, update progres, dan cari tim ditulis di thread yang tertaut ke issue atau PR. Orang berikutnya bisa membaca jawabannya.' },
  { icon: ChatIcon, title: 'GitHub Discussions untuk yang cepat', text: 'Tanya cepat, cari tim, atau ikut diskusi lintas project di organisasi. Hasil obrolan penting dirangkum lagi di forum project.' },
];

/**
 * Blok diskusi: penjelasan di kiri, panel forum di kanan.
 * Data thread tidak lagi dipalsukan di frontend; thread asli dibuka dari halaman project.
 */
export default function DiscussionShowcase() {
  return (
    <div id="discussions" className="grid scroll-mt-24 items-start gap-10 md:grid-cols-[1.1fr_0.9fr] md:gap-14">
      <Reveal className="order-2 md:order-1">
        <div className="rounded-2xl border border-line bg-white">
          <div className="flex items-center justify-between border-b border-line px-5 py-3">
            <p className="text-sm font-bold text-ink">Forum project</p>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-500">live</span>
          </div>
          <div className="px-6 py-14 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl border border-line bg-paper text-brand-600">
              <ForumIcon size={22} />
            </span>
            <p className="mt-4 text-sm font-semibold text-ink">Belum ada thread yang ditampilkan.</p>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
              Thread dibuat di halaman masing-masing project. Pilih project, buka tab Diskusi, lalu mulai percakapan dengan maintainer.
            </p>
            <Link
              to="/forum"
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              Buka forum <ArrowRightIcon size={15} />
            </Link>
          </div>
        </div>
      </Reveal>

      <Reveal className="order-1 md:order-2" delay={0.1}>
        <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-brand-600">Forum &amp; Diskusi</p>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Tanya di tempat yang tepat, konteksnya nggak hilang.</h2>
        <div className="mt-8 space-y-6">
          {POINTS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-white text-brand-600"><Icon size={20} /></span>
              <div>
                <h3 className="font-bold text-ink">{title}</h3>
                <p className="mt-1 leading-relaxed text-slate-600">{text}</p>
              </div>
            </div>
          ))}
        </div>
        <a href={COMMUNITY_URL} target="_blank" rel="noreferrer" className="mt-8 inline-flex items-center gap-2 rounded-xl border border-line bg-white px-5 py-3 font-semibold text-ink transition hover:border-slate-400">
          <ChatIcon size={18} /> GitHub Discussions
        </a>
      </Reveal>
    </div>
  );
}
