import { useEffect, useRef, useState } from 'react';
import { useInView, usePrefersReducedMotion } from '../hooks';
import PortfolioMachineFigure, { type MachinePart } from './illustrations/PortfolioMachineFigure';
import {
  MAX_CLAIMS,
  POS,
  canClaim,
  canSubmit,
  claim,
  initialMachine,
  statusText,
  step,
  submit,
  type MachineState,
  type PrKind,
} from './illustrations/machineModel';
import Reveal from './Reveal';

const LEGEND: { part: MachinePart; title: string; text: string }[] = [
  { part: 'claim', title: 'Rak klaim', text: 'Dua slot. Klaim mencegah satu issue dikerjakan dobel, dan lepas otomatis setelah 7 hari.' },
  { part: 'review', title: 'Gantry review', text: 'Maintainer membaca setiap PR sebelum merge. Lampunya hijau atau merah.' },
  { part: 'reject', title: 'Pendorong penolak', text: 'PR yang cuma ganti spasi atau typo didorong keluar. Tidak dihitung ke portofolio.' },
  { part: 'stamp', title: 'Stempel contribo:valid', text: 'Label dari maintainer yang bukan penulis PR. Tanpa label ini, PR tidak tercatat.' },
  { part: 'portfolio', title: 'Baki portofolio', text: 'Tumpukan PR terverifikasi. Ini yang tampil di profil publikmu.' },
];

/** Urutan PR pada demo otomatis: dua PR bermakna, lalu satu yang cuma ganti spasi. */
const DEMO_SEQUENCE: PrKind[] = ['meaningful', 'meaningful', 'whitespace'];
/** Jeda antar-langkah demo saat mesin kosong (ms). */
const DEMO_GAP_MS = 700;
/** Lama demo dijeda setelah pengguna menekan tombol (ms). */
const DEMO_PAUSE_MS = 8000;
/** Setelah sekian PR terverifikasi, demo mengosongkan mesin dan mulai lagi. */
const DEMO_STACK_LIMIT = 8;

/**
 * Section "mesin portofolio": figur isometrik interaktif yang menjelaskan aturan
 * klaim → review → label → portofolio dengan benda yang benar-benar bergerak.
 * Simulasi hanya berjalan saat section terlihat di layar.
 */
export default function PortfolioMachine() {
  const reduced = usePrefersReducedMotion();
  const { ref, inView } = useInView<HTMLDivElement>(0.15);
  const [highlighted, setHighlighted] = useState<MachinePart | null>(null);

  // State mesin disimpan di ref dan dimajukan per frame; `setFrame` memicu render ulang.
  const machine = useRef<MachineState>(initialMachine());
  const [, setFrame] = useState(0);
  const m = machine.current;
  const update = (next: MachineState) => {
    machine.current = next;
    setFrame((f) => f + 1);
  };

  // Demo otomatis: selama tidak ada interaksi, mesin terus mengklaim dan mengirim PR
  // berulang-ulang. Klik tombol apa pun menjedanya sebentar supaya pengguna bisa mencoba sendiri.
  const pausedUntil = useRef(0);
  const idleSince = useRef(0);
  const demoIndex = useRef(0);
  const [demoActive, setDemoActive] = useState(true);

  useEffect(() => {
    if (!inView || reduced) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // dt dibatasi supaya kartu tidak "melompat" setelah tab kembali aktif.
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;
      const cur = machine.current;
      step(cur, dt);

      const idle = cur.token === null && cur.pusher === 0;
      if (!idle) idleSince.current = now;
      const demo = now >= pausedUntil.current;
      if (demo && idle && now - idleSince.current > DEMO_GAP_MS) {
        if (cur.verified >= DEMO_STACK_LIMIT) {
          // Baki penuh: kosongkan dan mulai lagi supaya tumpukan terus terlihat tumbuh.
          machine.current = initialMachine();
        } else if (cur.claims === 0) {
          machine.current = claim(cur);
        } else {
          machine.current = submit(cur, DEMO_SEQUENCE[demoIndex.current++ % DEMO_SEQUENCE.length], false);
        }
        idleSince.current = now;
      }
      setDemoActive(demo);
      setFrame((f) => f + 1);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, reduced, POS.scanX, POS.gateX, POS.pressX, POS.trayX]);

  /** Aksi dari pengguna: jeda demo otomatis, lalu terapkan perubahan. */
  const act = (next: MachineState) => {
    pausedUntil.current = performance.now() + DEMO_PAUSE_MS;
    update(next);
  };
  const send = (kind: PrKind) => act(submit(m, kind, reduced));

  return (
    <section id="machine" className="scroll-mt-16 border-t border-line bg-paper">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <Reveal className="max-w-2xl">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-brand-600">Di balik layar</p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Dari klaim sampai portofolio, sebagai mesin.</h2>
          <p className="mt-4 text-[17px] leading-relaxed text-slate-600">
            Aturan Contribo kami bangun jadi mesin kecil. Klaim issue, kirim PR, lalu lihat apa yang terjadi pada PR yang bermakna dan yang cuma ganti spasi.
          </p>
        </Reveal>

        <Reveal delay={0.1}>
          <figure ref={ref} className="mt-10 overflow-hidden rounded-2xl border border-line bg-white">
            {/* Kepala kartu figur */}
            <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
              <p className="text-sm font-bold text-ink">
                <span className="mr-2 font-mono font-medium text-slate-400">Fig. 1</span>Mesin portofolio Contribo
              </p>
              <p className="flex items-center gap-2 text-xs text-slate-500">
                {!reduced && (
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-semibold ${demoActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${demoActive ? 'blink bg-emerald-500' : 'bg-slate-400'}`} />
                    {demoActive ? 'Demo berjalan' : 'Giliranmu, demo dijeda'}
                  </span>
                )}
                <span className="hidden sm:inline">Arahkan kursor atau Tab ke bagian mesin</span>
              </p>
            </figcaption>

            <div className="grid lg:grid-cols-[1fr_300px]">
              <div className="px-3 py-6 sm:px-6">
                <PortfolioMachineFigure state={m} highlighted={highlighted} onHighlight={setHighlighted} />
              </div>

              <div className="flex flex-col gap-6 border-t border-line p-5 lg:border-l lg:border-t-0">
                {/* Readout langsung dari model */}
                <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line font-mono text-sm" aria-live="polite">
                  <div className="bg-white p-3">
                    <dt className="text-[11px] uppercase tracking-wide text-slate-500">Klaim aktif</dt>
                    <dd className="mt-1 text-lg font-semibold text-ink">{m.claims}/{MAX_CLAIMS}</dd>
                  </div>
                  <div className="bg-white p-3">
                    <dt className="text-[11px] uppercase tracking-wide text-slate-500">Terverifikasi</dt>
                    <dd className="mt-1 text-lg font-semibold text-brand-600">{m.verified}</dd>
                  </div>
                  <div className="bg-white p-3">
                    <dt className="text-[11px] uppercase tracking-wide text-slate-500">Ditolak</dt>
                    <dd className="mt-1 text-lg font-semibold text-amber-700">{m.rejected}</dd>
                  </div>
                  <div className="bg-white p-3">
                    <dt className="text-[11px] uppercase tracking-wide text-slate-500">Status</dt>
                    <dd className="mt-1 text-xs font-semibold leading-snug text-ink">{statusText(m)}</dd>
                  </div>
                </dl>

                {/* Kontrol */}
                <div className="space-y-2">
                  <button
                    onClick={() => act(claim(m))}
                    disabled={!canClaim(m)}
                    className="w-full rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {canClaim(m) ? '① Klaim issue' : `Maks. ${MAX_CLAIMS} klaim aktif`}
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => send('meaningful')}
                      disabled={!canSubmit(m)}
                      className="rounded-lg bg-ink px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Kirim PR: perbaiki bug
                    </button>
                    <button
                      onClick={() => send('whitespace')}
                      disabled={!canSubmit(m)}
                      className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm font-semibold text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Kirim PR: ganti spasi
                    </button>
                  </div>
                  <button
                    onClick={() => act(initialMachine())}
                    className="w-full py-1 text-xs font-semibold text-slate-500 hover:text-ink"
                  >
                    Atur ulang mesin
                  </button>
                </div>

                {/* Legenda, tersinkron dengan sorotan di figur */}
                <ol className="space-y-1">
                  {LEGEND.map((item, i) => {
                    const on = highlighted === item.part;
                    return (
                      <li
                        key={item.part}
                        onPointerEnter={() => setHighlighted(item.part)}
                        onPointerLeave={() => setHighlighted(null)}
                        className={`flex gap-3 rounded-lg p-2 transition-colors ${on ? 'bg-brand-50' : ''}`}
                      >
                        <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white transition-colors ${on ? 'bg-brand-600' : 'bg-ink'}`}>{i + 1}</span>
                        <div>
                          <p className="text-sm font-semibold text-ink">{item.title}</p>
                          {on && <p className="enter mt-0.5 text-xs leading-relaxed text-slate-600">{item.text}</p>}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}
