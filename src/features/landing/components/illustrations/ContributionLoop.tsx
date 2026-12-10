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
  { label: 'Diskusi', sub: 'forum + GitHub', x: 230, y: 330, status: '3 balasan baru' },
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
        <title id="loop-title">Siklus kontribusi: pilih issue, kerjakan di GitHub, diskusi di forum dan GitHub Discussions, lalu masuk portofolio.</title>

        {/* Jalur dasar, jejak progres, dan titik yang berjalan (di belakang kartu tahap) */}
        <path ref={pathRef} d={LOOP_PATH} fill="none" stroke="var(--color-line)" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
        <path ref={trailRef} d={LOOP_PATH} fill="none" stroke="var(--color-brand-500)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="0 2000" />
        {!reduced && (
          <g ref={dotRef} transform="translate(230 90)" aria-hidden="true">
            <circle r="9" fill="var(--color-brand-500)" opacity="0.18" />
            <circle r="5" fill="var(--color-brand-600)" stroke="#fff" strokeWidth="2" />
          </g>
        )}

        {/* Meja dan mahasiswa dengan laptop */}
        <g aria-hidden="true">
          {/* Bayangan lembut di bawah meja */}
          <ellipse cx="230" cy="281" rx="74" ry="4" fill="var(--color-brand-100)" opacity="0.65" />

          {/* Bahu, lengan, dan hoodie (tetap tenang saat kepala mengangguk) */}
          <g>
            {/* Lengan kiri & kanan melengkung ke arah keyboard di balik layar */}
            <path
              d="M188 228 C178 232 174 246 176 262 L188 262 Z"
              fill="var(--color-brand-200)"
              stroke="var(--color-ink)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M272 228 C282 232 286 246 284 262 L272 262 Z"
              fill="var(--color-brand-200)"
              stroke="var(--color-ink)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            {/* Badan hoodie */}
            <path
              d="M186 236 C188 212 204 203 230 203 C256 203 272 212 274 236 Z"
              fill="var(--color-brand-100)"
              stroke="var(--color-ink)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Kerah / tudung hoodie di sekitar leher */}
            <path
              d="M212 205 Q220 214 230 214 Q240 214 248 205"
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            {/* Tali hoodie */}
            <path
              d="M223 213 L222 221 M237 213 L238 221"
              stroke="var(--color-brand-600)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {/* Leher */}
            <path
              d="M223 195 L223 207 Q230 211 237 207 L237 195 Z"
              fill="#e8c3a8"
              stroke="var(--color-ink)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </g>

          {/* Kepala, rambut, kacamata, dan headphone (mengangguk pelan) */}
          <g className="nod">
            {/* Band headphone di atas kepala */}
            <path
              d="M210 177 C210 155 219 150 230 150 C241 150 250 155 250 177"
              fill="none"
              stroke="var(--color-brand-600)"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M210 177 C210 155 219 150 230 150 C241 150 250 155 250 177"
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.25"
            />

            {/* Telinga & earcup headphone */}
            <rect x="205.5" y="172" width="6.5" height="14" rx="3.2" fill="var(--color-brand-500)" stroke="var(--color-ink)" strokeWidth="1.8" />
            <rect x="248" y="172" width="6.5" height="14" rx="3.2" fill="var(--color-brand-500)" stroke="var(--color-ink)" strokeWidth="1.8" />

            {/* Rambut bagian belakang */}
            <path
              d="M211 178 C210 160 218 154 230 154 C242 154 250 160 249 178 Z"
              fill="var(--color-ink)"
            />

            {/* Bentuk wajah yang lebih proporsional */}
            <path
              d="M212.5 176 C212.5 162 220 158 230 158 C240 158 247.5 162 247.5 176 C247.5 190 240 198.5 230 198.5 C220 198.5 212.5 190 212.5 176 Z"
              fill="#f5d7c1"
              stroke="var(--color-ink)"
              strokeWidth="2"
            />

            {/* Poni & volume rambut depan */}
            <path
              d="M211.5 176 C211.5 161 219 154.5 231 154.5 C242 154.5 248.5 161 248.5 175 C245 169 240 166.5 235 166.5 C231 166.5 227 170 221 171.5 C216.5 172.5 213.5 174 211.5 176 Z"
              fill="var(--color-ink)"
            />
            {/* Kilau halus di rambut */}
            <path
              d="M223 159 Q230 157 237 160"
              fill="none"
              stroke="#fff"
              strokeWidth="1.3"
              strokeLinecap="round"
              opacity="0.32"
            />

            {/* Pipi merona halus */}
            <ellipse cx="218.5" cy="186.5" rx="3" ry="1.6" fill="#f4978e" opacity="0.45" />
            <ellipse cx="241.5" cy="186.5" rx="3" ry="1.6" fill="#f4978e" opacity="0.45" />

            {/* Alis */}
            <path d="M219.5 175.5 Q223 174 226.5 175.5" fill="none" stroke="var(--color-ink)" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M233.5 175.5 Q237 174 240.5 175.5" fill="none" stroke="var(--color-ink)" strokeWidth="1.4" strokeLinecap="round" />

            {/* Kacamata bundar modern */}
            <g>
              <circle cx="223" cy="181.5" r="5.2" fill="#fff" fillOpacity="0.35" stroke="var(--color-ink)" strokeWidth="1.5" />
              <circle cx="237" cy="181.5" r="5.2" fill="#fff" fillOpacity="0.35" stroke="var(--color-ink)" strokeWidth="1.5" />
              <path d="M228.2 181.5 H231.8" stroke="var(--color-ink)" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M213 180.5 L217.8 181.2 M242.2 181.2 L247 180.5" stroke="var(--color-ink)" strokeWidth="1.3" strokeLinecap="round" />
            </g>

            {/* Mata: tersenyum lebar saat tahap Portofolio (PR valid) */}
            {active === 3 ? (
              <g fill="none" stroke="var(--color-ink)" strokeWidth="1.7" strokeLinecap="round">
                <path d="M220.6 182.2 Q223 179.4 225.4 182.2" />
                <path d="M234.6 182.2 Q237 179.4 239.4 182.2" />
              </g>
            ) : (
              <g>
                <circle cx="223" cy="181.8" r="1.8" fill="var(--color-ink)" />
                <circle cx="237" cy="181.8" r="1.8" fill="var(--color-ink)" />
                <circle cx="223.6" cy="181.1" r="0.6" fill="#fff" />
                <circle cx="237.6" cy="181.1" r="0.6" fill="#fff" />
              </g>
            )}

            {/* Senyum */}
            {active === 3 ? (
              <path d="M225.5 190 Q230 194.8 234.5 190" fill="none" stroke="var(--color-ink)" strokeWidth="1.7" strokeLinecap="round" />
            ) : (
              <path d="M226.5 190.5 Q230 193.3 233.5 190.5" fill="none" stroke="var(--color-ink)" strokeWidth="1.6" strokeLinecap="round" />
            )}
          </g>

          {/* Bagian belakang layar laptop, dihiasi stiker */}
          <rect x="174" y="214" width="112" height="62" rx="8" fill="#f4f3ef" stroke="var(--color-ink)" strokeWidth="2" />
          {/* Aksen tepi bawah & engsel laptop */}
          <path d="M175 269 H285" stroke="var(--color-line)" strokeWidth="1.5" />
          <rect x="216" y="271" width="28" height="3" rx="1.5" fill="#d4d3ce" />

          {/* Stiker </> */}
          <circle cx="204" cy="238" r="11" fill="var(--color-brand-600)" />
          <text x="204" y="241" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff" fontFamily="JetBrains Mono, monospace">&lt;/&gt;</text>

          {/* Stiker PR #1 */}
          <g transform="rotate(-8 252 254)">
            <rect x="234" y="246" width="38" height="16" rx="8" fill="#fcd34d" stroke="var(--color-ink)" strokeWidth="1.5" />
            <text x="253" y="257.5" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="var(--color-ink)">PR #1</text>
          </g>

          {/* Stiker kilau kecil */}
          <path d="M240 228 l3 -3 3 3 -3 3z" fill="#22d3ee" />

          {/* Alas meja */}
          <line x1="154" y1="278" x2="306" y2="278" stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round" />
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
      </svg>
    </figure>
  );
}
