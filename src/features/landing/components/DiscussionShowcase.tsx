import { useEffect, useState } from 'react';
import { DISCORD_URL, THREADS } from '../data';
import { useInView, usePrefersReducedMotion } from '../hooks';
import { ChatIcon, ForumIcon } from './Icons';
import Reveal from './Reveal';

/** Jeda antar-pesan saat thread "diputar" (ms); indikator mengetik tampil selama jeda ini. */
const MESSAGE_GAP_MS = 1100;

interface Props {
  /** Indeks thread aktif; dikendalikan LandingPage supaya kartu project bisa membukanya. */
  activeThread: number;
  onSelectThread: (index: number) => void;
}

const POINTS = [
  { icon: ForumIcon, title: 'Forum per project', text: 'Pertanyaan, update progres, dan cari tim ditulis di thread yang tertaut ke issue atau PR. Orang berikutnya bisa membaca jawabannya.' },
  { icon: ChatIcon, title: 'Discord untuk yang cepat', text: 'Voice call singkat, pair programming, dan office hours bareng maintainer. Hasil obrolan penting dirangkum lagi di forum.' },
];

/**
 * Blok diskusi: penjelasan di kiri, mock thread di kanan.
 * Pesan muncul satu per satu dengan indikator "sedang mengetik", seperti obrolan sungguhan.
 */
export default function DiscussionShowcase({ activeThread, onSelectThread }: Props) {
  const thread = THREADS[activeThread];
  const reduced = usePrefersReducedMotion();
  const { ref, inView } = useInView<HTMLDivElement>(0.3);
  const [shown, setShown] = useState(1);

  // Mulai ulang dari pesan pertama setiap thread berganti.
  useEffect(() => setShown(1), [activeThread]);

  useEffect(() => {
    if (reduced) {
      setShown(thread.messages.length);
      return;
    }
    if (!inView || shown >= thread.messages.length) return;
    const id = window.setTimeout(() => setShown((n) => n + 1), MESSAGE_GAP_MS);
    return () => window.clearTimeout(id);
  }, [inView, shown, thread, reduced]);

  const typing = !reduced && inView && shown < thread.messages.length;
  const nextAuthor = thread.messages[shown]?.author;

  return (
    <div id="discussions" className="grid scroll-mt-24 items-start gap-10 md:grid-cols-[1.1fr_0.9fr] md:gap-14">
      <Reveal className="order-2 md:order-1">
        <div ref={ref} className="rounded-2xl border border-line bg-white">
          <div className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line px-3 pt-3" role="tablist" aria-label="Contoh thread diskusi">
            {THREADS.map((t, i) => {
              const on = i === activeThread;
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={on}
                  aria-controls="thread-panel"
                  onClick={() => onSelectThread(i)}
                  className={`relative shrink-0 rounded-t-lg px-3.5 py-2.5 text-sm font-semibold transition-colors ${on ? 'text-ink' : 'text-slate-500 hover:text-ink'}`}
                >
                  {t.tab}
                  {on && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-brand-600" />}
                </button>
              );
            })}
          </div>

          <div id="thread-panel" role="tabpanel" className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-slate-500">contribo-id/{thread.project}</span>
              <span className="rounded-md border border-line px-1.5 py-0.5 font-mono text-[11px] text-slate-600">{thread.linkedRef}</span>
            </div>
            <h3 className="mt-2 text-lg font-bold leading-snug text-ink">{thread.title}</h3>

            <ul className="mt-5 min-h-[260px] space-y-4" aria-live="polite">
              {thread.messages.slice(0, shown).map((m, i) => (
                <li key={`${thread.id}-${i}`} className="enter flex gap-3">
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold text-white ${m.color}`}>{m.author[0]}</span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-1.5 text-sm">
                      <b className="text-ink">{m.author}</b>
                      {m.role && <span className="rounded bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-white">{m.role}</span>}
                      <span className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${m.source === 'discord' ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-600'}`}>
                        {m.source === 'discord' ? <ChatIcon size={11} /> : <ForumIcon size={11} />}
                        {m.source === 'discord' ? 'Discord' : 'Forum'}
                      </span>
                    </p>
                    <p className="mt-1 text-[15px] leading-relaxed text-slate-700">{m.text}</p>
                  </div>
                </li>
              ))}
              {typing && (
                <li className="enter flex items-center gap-2 pl-11 text-xs text-slate-500">
                  <span className="inline-flex gap-1" aria-hidden="true">
                    <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400" />
                    <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400" />
                    <span className="typing-dot h-1.5 w-1.5 rounded-full bg-slate-400" />
                  </span>
                  {nextAuthor} sedang mengetik
                </li>
              )}
            </ul>
          </div>
        </div>
      </Reveal>

      <Reveal className="order-1 md:order-2" delay={0.1}>
        <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-brand-600">Forum &amp; Discord</p>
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
        <a href={DISCORD_URL} className="mt-8 inline-flex items-center gap-2 rounded-xl border border-line bg-white px-5 py-3 font-semibold text-ink transition hover:border-slate-400">
          <ChatIcon size={18} /> Join Discord
        </a>
      </Reveal>
    </div>
  );
}
