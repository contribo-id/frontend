import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { usePrefersReducedMotion } from '../../hooks';

/**
 * Ilustrasi hero: siklus kontribusi mahasiswa.
 *
 * Empat kartu tahap ada di tengah tiap sisi persegi panjang membulat. Sebuah titik
 * berjalan mengelilingi jalur; kartu yang baru dilewati titik menyala. Di tengah
 * ada mahasiswa dengan laptop, dan gelembung status di atasnya berganti sesuai tahap.
 *
 * Geometri jalur dipilih supaya keempat kartu berjarak sama (tepat 1/4 keliling),
 * sehingga tahap aktif cukup dihitung dari floor(progres * 4).
 */

// Jalur dimulai dari tengah sisi atas (kartu tahap 1), searah jarum jam.
const LOOP_PATH =
  'M230 90 H330 A40 40 0 0 1 370 130 V290 A40 40 0 0 1 330 330 H130 A40 40 0 0 1 90 290 V130 A40 40 0 0 1 130 90 Z';
const LOOP_DURATION_MS = 10_000;

const STAGES = [
  { label: 'Pilih issue', sub: 'good first issue', x: 230, y: 90, status: '$ gh issue view 38' },
  { label: 'Kerjakan', sub: 'di GitHub Org', x: 370, y: 210, status: '$ git push origin fix-38' },
  { label: 'Diskusi', sub: 'forum + Discord', x: 230, y: 330, status: '3 balasan baru' },
  { label: 'Portofolio', sub: 'PR terverifikasi', x: 90, y: 210, status: '✓ merged · valid' },
];

const CARD_W = 132;
const CARD_H = 54;

/** Ikon kecil per tahap, digambar relatif ke titik (0,0). */
function StageGlyph({ index }: { index: number }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const };
  switch (index) {
    case 0:
      return <g {...common}><circle r="7" /><circle r="1.6" fill="currentColor" /></g>;
    case 1:
      return (
        <g {...common}>
          <circle cx="-4" cy="-5" r="2" /><circle cx="-4" cy="5" r="2" /><circle cx="5" cy="5" r="2" />
          <path d="M-4 -3v6M5 3v-3a3 3 0 0 0-3-3h-2" />
        </g>
      );
    case 2:
      return <g {...common}><path d="M-7 -5h14v8h-6l-4 3v-3h-4z" /></g>;
    default:
      return <g {...common}><circle cy="-2" r="5" /><path d="m-2.2 -2 1.6 1.5 3-3M-3 2.5l-1.5 5.5 4.5-2 4.5 2-1.5-5.5" /></g>;
  }
}

export default function ContributionLoop() {
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const pathRef = useRef<SVGPathElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGGElement>(null);

  useEffect(() => {
    // Gerakan minimal: tanpa titik berjalan, tahap aktif cukup berganti tiap 3 detik.
    if (reduced) {
      const id = window.setInterval(() => setActive((i) => (i + 1) % STAGES.length), 3000);
      return () => window.clearInterval(id);
    }

    const path = pathRef.current;
    if (!path) return;
    const total = path.getTotalLength();
    let frame = 0;
    let lastStage = -1;
    const start = performance.now();

    const tick = (now: number) => {
      const progress = ((now - start) % LOOP_DURATION_MS) / LOOP_DURATION_MS;
      const point = path.getPointAtLength(progress * total);
      // Atribut diubah langsung lewat ref supaya React tidak me-render ulang tiap frame.
      dotRef.current?.setAttribute('transform', `translate(${point.x} ${point.y})`);
      trailRef.current?.setAttribute('stroke-dasharray', `${progress * total} ${total}`);

      const stage = Math.floor(progress * STAGES.length);
      if (stage !== lastStage) {
        lastStage = stage;
        setActive(stage);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced]);

  return (
    <figure className="relative mx-auto w-full max-w-[480px]">
      <svg viewBox="0 0 460 420" className="is-visible h-auto w-full font-sans" role="img" aria-labelledby="loop-title">
        <title id="loop-title">Siklus kontribusi: pilih issue, kerjakan di GitHub, diskusi di forum dan Discord, lalu masuk portofolio.</title>

        {/* Jalur dasar dan jejak progres */}
        <path ref={pathRef} d={LOOP_PATH} fill="none" stroke="var(--color-line)" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
        <path ref={trailRef} d={LOOP_PATH} fill="none" stroke="var(--color-brand-500)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="0 2000" />

        {/* Meja dan mahasiswa dengan laptop */}
        <g aria-hidden="true">
          <g className="nod">
            <path d="M190 238 Q194 207 230 205 Q266 207 270 238 Z" fill="var(--color-brand-100)" stroke="var(--color-ink)" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="230" cy="180" r="18" fill="#f2d4bd" stroke="var(--color-ink)" strokeWidth="2" />
            <path d="M211.5 179 Q212 159 231 159 Q250 159 249 177 Q243 168 233 169 Q224 169 219 173 Q216 176 211.5 179 Z" fill="var(--color-ink)" />
            <circle cx="223.5" cy="184" r="1.6" fill="var(--color-ink)" />
            <circle cx="237" cy="184" r="1.6" fill="var(--color-ink)" />
            <path d="M226 191 Q230 194 234 191" fill="none" stroke="var(--color-ink)" strokeWidth="1.6" strokeLinecap="round" />
          </g>
          {/* Bagian belakang layar laptop, dihiasi stiker */}
          <rect x="172" y="206" width="116" height="68" rx="8" fill="#f4f3ef" stroke="var(--color-ink)" strokeWidth="2" />
          <circle cx="203" cy="232" r="11" fill="var(--color-brand-600)" />
          <text x="203" y="235" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff" fontFamily="JetBrains Mono, monospace">&lt;/&gt;</text>
          <g transform="rotate(-8 252 250)">
            <rect x="234" y="242" width="38" height="16" rx="8" fill="#fcd34d" stroke="var(--color-ink)" strokeWidth="1.5" />
            <text x="253" y="253.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="var(--color-ink)">PR #1</text>
          </g>
          <path d="M240 222 l3 -3 3 3 -3 3z" fill="#22d3ee" />
          <line x1="146" y1="276" x2="314" y2="276" stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="182" cy="273" rx="8" ry="4.5" fill="#f2d4bd" stroke="var(--color-ink)" strokeWidth="1.8" />
          <ellipse cx="278" cy="273" rx="8" ry="4.5" fill="#f2d4bd" stroke="var(--color-ink)" strokeWidth="1.8" />
        </g>

        {/* Gelembung status: berganti sesuai tahap aktif */}
        <g key={active} className="enter" aria-hidden="true">
          <rect x="250" y="130" width="154" height="26" rx="8" fill="var(--color-ink)" />
          <path d="M258 156 l-6 8 12 -8z" fill="var(--color-ink)" />
          <text x="259" y="147" fontSize="9.5" fill="#fff" fontFamily="JetBrains Mono, monospace">{STAGES[active].status}</text>
        </g>

        {/* Kartu tahap */}
        {STAGES.map((s, i) => {
          const on = i === active;
          return (
            <g key={s.label} transform={`translate(${s.x - CARD_W / 2} ${s.y - CARD_H / 2})`}>
              <rect
                width={CARD_W}
                height={CARD_H}
                rx="12"
                fill={on ? 'var(--color-brand-50)' : '#fff'}
                stroke={on ? 'var(--color-brand-500)' : 'var(--color-line)'}
                strokeWidth={on ? 1.75 : 1}
                style={{ transition: 'fill .3s, stroke .3s' }}
              />
              <g transform="translate(22 27)" style={{ color: on ? 'var(--color-brand-600)' : '#64748b', transition: 'color .3s' }}>
                <StageGlyph index={i} />
              </g>
              <text x="40" y="24" fontSize="12.5" fontWeight="700" fill="var(--color-ink)">{s.label}</text>
              <text x="40" y="39" fontSize="10" fill="#64748b">{s.sub}</text>
              <text x={CARD_W - 12} y="18" fontSize="9" fontWeight="700" textAnchor="end" fill={on ? 'var(--color-brand-600)' : '#94a3b8'}>{i + 1}</text>
            </g>
          );
        })}

        {/* Percikan kecil saat kontribusi masuk portofolio */}
        {active === 3 && (
          <g key="spark" stroke="var(--color-brand-500)" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <line className="pop" x1="20" y1="168" x2="12" y2="160" style={{ '--delay': '0.05s' } as CSSProperties} />
            <line className="pop" x1="40" y1="160" x2="38" y2="149" style={{ '--delay': '0.12s' } as CSSProperties} />
            <line className="pop" x1="62" y1="164" x2="68" y2="154" style={{ '--delay': '0.19s' } as CSSProperties} />
          </g>
        )}

        {/* Titik yang berjalan (disembunyikan bila gerakan minimal) */}
        {!reduced && (
          <g ref={dotRef} transform="translate(230 90)" aria-hidden="true">
            <circle r="9" fill="var(--color-brand-500)" opacity="0.18" />
            <circle r="5" fill="var(--color-brand-600)" stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>
    </figure>
  );
}
